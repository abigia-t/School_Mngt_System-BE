const EventEmitter = require("events").EventEmitter;
const Joi = require("joi");

const moment = require("moment-timezone");
moment.tz.setDefault("Africa/Addis_Ababa");

const _CONFIG = require("../config/index");
const { hashPassword, comparePassword } = require("../lib/crypto");
const {
  generateAccessToken,
  generateRefreshToken,
  verifyToken,
  getTokenExpiryDate,
} = require("../lib/jwt");
const { setAuthCookies, clearAuthCookies } = require("../lib/cookieConfig");

exports.healthcheck = async (req, res, next) => {
  return res.json({
    message: "Auth service active ✅",
  });
};

/**
 * Login endpoint - generates access and refresh tokens
 */
exports.login = async (req, res, next) => {
  console.log("🔐 [AUTH] Login request received");
  console.log("📍 [AUTH] Origin:", req.get("origin"));
  console.log("📍 [AUTH] Headers:", req.headers);
  console.log("📍 [AUTH] Body:", req.body);
  
  const workflow = new EventEmitter();

  workflow.on("validateData", (authPayload) => {
    console.log("✓ [AUTH] Validating login data");
    
    // Support both email (for admins) and username (for teachers/parents)
    const schema = Joi.object().keys({
      email: Joi.string().email().optional(),
      username: Joi.string().optional(),
      password: Joi.string().required(),
    }).or('email', 'username');

    const { error } = schema.validate(authPayload);

    if (error) {
      console.log("✗ [AUTH] Validation error:", error.details[0].message);
      res.status(400).json({ message: error.details[0].message });
      return;
    }

    console.log("✓ [AUTH] Validation passed");
    workflow.emit("searchUser", authPayload);
  });

  workflow.on("searchUser", async (payload) => {
    console.log("🔍 [AUTH] Searching for user");
    
    let user;
    
    // Search by email (for admins)
    if (payload.email) {
      console.log("🔍 [AUTH] Searching by email:", payload.email);
      user = await req.prismaRead.User.findUnique({
        where: {
          email: `${payload.email}`,
        },
      });
    }
    // Search by username (for teachers/parents)
    else if (payload.username) {
      console.log("🔍 [AUTH] Searching by username:", payload.username);
      // Find teacher or parent with this username
      const teacher = await req.prismaRead.Teacher.findUnique({
        where: {
          username: `${payload.username}`,
        },
      });
      
      if (teacher) {
        user = await req.prismaRead.User.findUnique({
          where: {
            id: teacher.userId,
          },
        });
      } else {
        // Try to find parent (parents don't have username field, so we search by email)
        // For now, we'll just fail if not found as teacher
        console.log("✗ [AUTH] User not found with username:", payload.username);
      }
    }

    if (!user) {
      console.log("✗ [AUTH] User not found");
      res.status(401).json({ message: "Invalid credentials" });
      return;
    }

    console.log("✓ [AUTH] User found:", user.email, "Role:", user.role);

    if (
      user.loginAttemptCount >= 5 &&
      moment().diff(user.lastLoginAttempt, "minutes") < 15
    ) {
      const remainingTime = 15 - moment().diff(user.lastLoginAttempt, "minutes");
      console.log("🔒 [AUTH] Account locked for:", user.email);
      res.status(429).json({
        message: `Too many login attempts. Please try again after ${remainingTime} minutes`,
      });
      return;
    }

    console.log("✓ [AUTH] Proceeding to password verification");
    workflow.emit("verifyPassword", user, payload);
  });

  workflow.on("verifyPassword", async (user, payload) => {
    console.log("🔑 [AUTH] Verifying password for:", user.email);
    
    try {
      const isPasswordValid = await comparePassword(payload.password, user.password);

      if (!isPasswordValid) {
        console.log("✗ [AUTH] Invalid password for:", user.email);
        
        const updatedUser = await req.prismaWrite.User.update({
          where: { id: user.id },
          data: {
            loginAttemptCount: {
              increment: 1,
            },
            lastLoginAttempt: moment().toISOString(),
          },
        });

        const remainingAttempts = 5 - updatedUser.loginAttemptCount;
        console.log("⚠️  [AUTH] Failed login attempt. Remaining:", remainingAttempts);
        
        if (remainingAttempts <= 0) {
          return res.status(429).json({
            message: "Account locked due to too many failed login attempts. Try again in 15 minutes.",
          });
        }

        res.status(401).json({
          message: `Invalid credentials. ${remainingAttempts} attempts remaining.`,
        });
        return;
      }

      console.log("✓ [AUTH] Password verified successfully");
      workflow.emit("generateTokens", user);
    } catch (error) {
      console.error("❌ [AUTH] Error during password comparison:", error);
      res.status(500).json({
        message: "Internal server error during authentication",
      });
    }
  });

  workflow.on("generateTokens", async (user) => {
    console.log("🎫 [AUTH] Generating tokens for:", user.email);
    
    try {
      const tokenPayload = {
        userId: user.id,
        email: user.email,
        role: user.role,
      };

      // Generate access token (15 minutes)
      const accessToken = generateAccessToken(tokenPayload, _CONFIG.JWT_Secret);
      console.log("✓ [AUTH] Access token generated");

      // Generate refresh token (7 days)
      const refreshToken = generateRefreshToken(tokenPayload, _CONFIG.JWT_Secret);
      console.log("✓ [AUTH] Refresh token generated");

      // Store refresh token in database
      const refreshTokenExpiry = getTokenExpiryDate("7d");
      await req.prismaWrite.RefreshToken.create({
        data: {
          token: refreshToken,
          userId: user.id,
          expiresAt: refreshTokenExpiry,
        },
      });

      console.log("✓ [AUTH] Refresh token stored in database");
      workflow.emit("respond", user, accessToken, refreshToken);
    } catch (error) {
      console.error("❌ [AUTH] Error generating tokens:", error);
      res.status(500).json({
        message: "Internal server error during token generation",
      });
    }
  });

  workflow.on("respond", async (user, accessToken, refreshToken) => {
    console.log("📤 [AUTH] Sending login response for:", user.email);
    
    try {
      // Reset login attempts on successful login
      await req.prismaWrite.User.update({
        where: { email: user.email },
        data: {
          loginAttemptCount: 0,
          lastLoginAttempt: moment().toISOString(),
        },
      });

      console.log("✓ [AUTH] Login attempts reset");

      // Set secure cookies
      setAuthCookies(res, accessToken, refreshToken);
      console.log("✓ [AUTH] Secure cookies set");

      console.log("✅ [AUTH] Login successful for:", user.email);
      
      return res.status(200).json({
        message: "Login successful",
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          requiresPasswordChange: user.requiresPasswordChange,
        },
        accessToken: accessToken,
        refreshToken: refreshToken,
      });
    } catch (error) {
      console.error("❌ [AUTH] Error during login response:", error);
      res.status(500).json({
        message: "Internal server error",
      });
    }
  });

  const authPayload = req.body;
  workflow.emit("validateData", authPayload);
};

/**
 * Refresh token endpoint - generates new access token
 */
exports.refreshToken = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({
        message: "Refresh token not found",
      });
    }

    // Verify refresh token
    const decoded = verifyToken(refreshToken, _CONFIG.JWT_Secret);

    // Check if refresh token exists in database and is not revoked
    const storedToken = await req.prismaRead.RefreshToken.findUnique({
      where: { token: refreshToken },
    });

    if (!storedToken || storedToken.revokedAt) {
      return res.status(401).json({
        message: "Refresh token is invalid or has been revoked",
      });
    }

    // Check if token has expired
    if (new Date() > storedToken.expiresAt) {
      return res.status(401).json({
        message: "Refresh token has expired",
      });
    }

    // Get user information
    const user = await req.prismaRead.User.findUnique({
      where: { id: decoded.userId },
    });

    if (!user) {
      return res.status(401).json({
        message: "User not found",
      });
    }

    // Generate new access token
    const tokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    const newAccessToken = generateAccessToken(tokenPayload, _CONFIG.JWT_Secret);

    // Set new access token in cookie
    const { setSecureCookie } = require("../lib/cookieConfig");
    setSecureCookie(res, "accessToken", newAccessToken, 15 * 60 * 1000);

    return res.status(200).json({
      message: "Token refreshed successfully",
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Error refreshing token:", error);
    return res.status(401).json({
      message: "Invalid refresh token",
    });
  }
};

/**
 * Logout endpoint - revokes refresh token and CSRF tokens
 */
exports.logout = async (req, res) => {
  try {
    const { revokeCSRFTokensOnLogout } = require("../middleware/csrf");
    const refreshToken = req.cookies.refreshToken;

    if (refreshToken) {
      // Revoke refresh token in database
      await req.prismaWrite.RefreshToken.update({
        where: { token: refreshToken },
        data: { revokedAt: new Date() },
      });
    }

    // Revoke CSRF tokens
    if (req._user) {
      revokeCSRFTokensOnLogout(req._user.id);
    }

    // Clear cookies
    res.clearCookie("accessToken");
    res.clearCookie("refreshToken");

    return res.status(200).json({
      message: "Logout successful",
    });
  } catch (error) {
    console.error("Error during logout:", error);
    return res.status(500).json({
      message: "Internal server error during logout",
    });
  }
};

/**
 * Register endpoint - creates new admin user
 */
exports.createUser = async (req, res, next) => {
  const workflow = new EventEmitter();

  workflow.on("validateData", (registerPayload) => {
    const schema = Joi.object().keys({
      name: Joi.string().required(),
      email: Joi.string().email().required(),
      password: Joi.string().min(8).required(),
    });

    const { error } = schema.validate(registerPayload);

    if (error) {
      res.status(400).json({ message: error.details[0].message });
      return;
    }

    workflow.emit("searchUser", registerPayload);
  });

  workflow.on("searchUser", async (payload) => {
    const user = await req.prismaRead.User.findUnique({
      where: {
        email: `${payload.email}`,
      },
    });

    if (user) {
      res.status(400).json({ message: "User already exists" });
      return;
    }

    workflow.emit("createUser", payload);
  });

  workflow.on("createUser", async (payload) => {
    try {
      const hashedPassword = await hashPassword(payload.password);
      const newAdmin = await req.prismaWrite.Admin.create({
        data: {
          name: payload.name,
          schoolName: _CONFIG.schoolName,
          user: {
            create: {
              email: payload.email,
              password: hashedPassword,
              role: "ADMIN",
            },
          },
        },
      });

      if (!newAdmin) {
        res
          .status(400)
          .json({ message: "User creation failed, Please try again" });
        return;
      }

      workflow.emit("respond", newAdmin);
    } catch (error) {
      console.error("Error during user creation:", error);
      res.status(500).json({
        message: "Internal server error during user creation",
      });
    }
  });

  workflow.on("respond", (user) => {
    return res.status(201).json({
      message: "User created successfully",
      user: {
        id: user.id,
        name: user.name,
        email: user.user?.email,
      },
    });
  });

  const registerPayload = req.body;
  workflow.emit("validateData", registerPayload);
};

/**
 * Change password endpoint
 */
exports.changePassword = async (req, res) => {
  try {
    const { newPassword, currentPassword } = req.body;
    const userId = req._user?.userId;

    if (!userId) {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }

    if (!newPassword) {
      return res.status(400).json({
        message: "New password is required",
      });
    }

    // Get user
    const user = await req.prismaRead.User.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // If not first login, verify current password
    if (!user.requiresPasswordChange && currentPassword) {
      const isPasswordValid = await comparePassword(currentPassword, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({
          message: "Current password is incorrect",
        });
      }
    }

    // Hash new password
    const hashedPassword = await hashPassword(newPassword);

    // Update password
    const updatedUser = await req.prismaWrite.User.update({
      where: { id: userId },
      data: {
        password: hashedPassword,
        requiresPasswordChange: false,
        passwordChangedAt: new Date(),
      },
    });

    console.log("✅ [AUTH] Password changed successfully for user:", userId);

    return res.status(200).json({
      message: "Password changed successfully",
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        role: updatedUser.role,
        requiresPasswordChange: updatedUser.requiresPasswordChange,
      },
    });
  } catch (error) {
    console.error("Error changing password:", error);
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};
