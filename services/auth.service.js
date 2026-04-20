/**
 * Authentication Service
 * Handles all authentication-related business logic
 */

const moment = require("moment-timezone");
moment.tz.setDefault("Africa/Addis_Ababa");

const { hashPassword, comparePassword } = require("../lib/crypto");
const {
  generateAccessToken,
  generateRefreshToken,
  verifyToken,
  getTokenExpiryDate,
} = require("../lib/jwt");
const { logger } = require("../lib/logger");
const {
  ValidationError,
  AuthenticationError,
  ConflictError,
  RateLimitError,
} = require("../lib/errorHandler");

class AuthService {
  constructor(prismaRead, prismaWrite, config) {
    this.prismaRead = prismaRead;
    this.prismaWrite = prismaWrite;
    this.config = config;
  }

  /**
   * Login user with email and password
   * @param {string} email - User email
   * @param {string} password - User password
   * @returns {Object} - User data and tokens
   */
  async login(email, password) {
    try {
      // Find user by email
      const user = await this.prismaRead.User.findUnique({
        where: { email },
      });

      if (!user) {
        logger.warn(`Login attempt with non-existent email: ${email}`);
        throw new AuthenticationError("Invalid email or password");
      }

      // Check login attempt lockout
      if (
        user.loginAttemptCount >= 5 &&
        moment().diff(user.lastLoginAttempt, "minutes") < 15
      ) {
        const remainingTime =
          15 - moment().diff(user.lastLoginAttempt, "minutes");
        logger.warn(
          `Login attempt for locked account: ${email}, remaining time: ${remainingTime}m`
        );
        throw new RateLimitError(
          `Too many login attempts. Please try again after ${remainingTime} minutes`
        );
      }

      // Verify password
      const isPasswordValid = await comparePassword(password, user.password);

      if (!isPasswordValid) {
        const updatedUser = await this.prismaWrite.User.update({
          where: { email },
          data: {
            loginAttemptCount: { increment: 1 },
            lastLoginAttempt: moment().toISOString(),
          },
        });

        const remainingAttempts = 5 - updatedUser.loginAttemptCount;
        logger.warn(
          `Failed login attempt for user: ${email}, remaining attempts: ${remainingAttempts}`
        );

        if (remainingAttempts <= 0) {
          throw new RateLimitError(
            "Account locked due to too many failed login attempts. Try again in 15 minutes."
          );
        }

        throw new AuthenticationError(
          `Invalid email or password. ${remainingAttempts} attempts remaining.`
        );
      }

      // Generate tokens
      const tokens = await this.generateTokens(user);

      // Reset login attempts on successful login
      await this.prismaWrite.User.update({
        where: { email },
        data: {
          loginAttemptCount: 0,
          lastLoginAttempt: moment().toISOString(),
        },
      });

      logger.info(`User logged in successfully: ${email}`);

      return {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
        },
        tokens,
      };
    } catch (error) {
      if (
        error instanceof AuthenticationError ||
        error instanceof RateLimitError
      ) {
        throw error;
      }
      logger.error(`Login error for ${email}:`, error);
      throw new AuthenticationError("Authentication failed");
    }
  }

  /**
   * Generate access and refresh tokens
   * @param {Object} user - User object
   * @returns {Object} - Access and refresh tokens
   */
  async generateTokens(user) {
    try {
      const tokenPayload = {
        userId: user.id,
        email: user.email,
        role: user.role,
      };

      // Generate access token (15 minutes)
      const accessToken = generateAccessToken(
        tokenPayload,
        this.config.JWT_Secret
      );

      // Generate refresh token (7 days)
      const refreshToken = generateRefreshToken(
        tokenPayload,
        this.config.JWT_Secret
      );

      // Store refresh token in database
      const refreshTokenExpiry = getTokenExpiryDate("7d");
      await this.prismaWrite.RefreshToken.create({
        data: {
          token: refreshToken,
          userId: user.id,
          expiresAt: refreshTokenExpiry,
        },
      });

      logger.debug(`Tokens generated for user: ${user.email}`);

      return {
        accessToken,
        refreshToken,
      };
    } catch (error) {
      logger.error("Error generating tokens:", error);
      throw new Error("Token generation failed");
    }
  }

  /**
   * Refresh access token using refresh token
   * @param {string} refreshToken - Refresh token
   * @returns {Object} - New access token and user data
   */
  async refreshAccessToken(refreshToken) {
    try {
      if (!refreshToken) {
        throw new AuthenticationError("Refresh token not found");
      }

      // Verify refresh token
      const decoded = verifyToken(refreshToken, this.config.JWT_Secret);

      // Check if refresh token exists in database and is not revoked
      const storedToken = await this.prismaRead.RefreshToken.findUnique({
        where: { token: refreshToken },
      });

      if (!storedToken || storedToken.revokedAt) {
        logger.warn(`Attempt to use revoked refresh token for user: ${decoded.userId}`);
        throw new AuthenticationError(
          "Refresh token is invalid or has been revoked"
        );
      }

      // Check if token has expired
      if (new Date() > storedToken.expiresAt) {
        logger.warn(`Attempt to use expired refresh token for user: ${decoded.userId}`);
        throw new AuthenticationError("Refresh token has expired");
      }

      // Get user information
      const user = await this.prismaRead.User.findUnique({
        where: { id: decoded.userId },
      });

      if (!user) {
        logger.warn(`User not found for refresh token: ${decoded.userId}`);
        throw new AuthenticationError("User not found");
      }

      // Generate new access token
      const tokenPayload = {
        userId: user.id,
        email: user.email,
        role: user.role,
      };

      const newAccessToken = generateAccessToken(
        tokenPayload,
        this.config.JWT_Secret
      );

      logger.debug(`Access token refreshed for user: ${user.email}`);

      return {
        accessToken: newAccessToken,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
        },
      };
    } catch (error) {
      if (error instanceof AuthenticationError) {
        throw error;
      }
      logger.error("Error refreshing token:", error);
      throw new AuthenticationError("Token refresh failed");
    }
  }

  /**
   * Logout user - revoke refresh token
   * @param {string} refreshToken - Refresh token to revoke
   * @param {string} userId - User ID for CSRF token revocation
   */
  async logout(refreshToken, userId) {
    try {
      if (refreshToken) {
        // Revoke refresh token in database
        await this.prismaWrite.RefreshToken.update({
          where: { token: refreshToken },
          data: { revokedAt: new Date() },
        });
      }

      logger.info(`User logged out: ${userId}`);
    } catch (error) {
      logger.error(`Error during logout for user ${userId}:`, error);
      throw new Error("Logout failed");
    }
  }

  /**
   * Register new admin user
   * @param {Object} data - Registration data (name, email, password)
   * @returns {Object} - Created user data
   */
  async registerAdmin(data) {
    try {
      const { name, email, password } = data;

      // Check if user already exists
      const existingUser = await this.prismaRead.User.findUnique({
        where: { email },
      });

      if (existingUser) {
        logger.warn(`Registration attempt with existing email: ${email}`);
        throw new ConflictError("User already exists");
      }

      // Hash password
      const hashedPassword = await hashPassword(password);

      // Create admin user
      const newAdmin = await this.prismaWrite.Admin.create({
        data: {
          name,
          schoolName: this.config.schoolName,
          user: {
            create: {
              email,
              password: hashedPassword,
              role: "ADMIN",
            },
          },
        },
      });

      logger.info(`New admin user registered: ${email}`);

      return {
        id: newAdmin.id,
        name: newAdmin.name,
        email: newAdmin.user?.email,
      };
    } catch (error) {
      if (error instanceof ConflictError) {
        throw error;
      }
      logger.error(`Error registering admin user: ${data.email}`, error);
      throw new Error("User registration failed");
    }
  }

  /**
   * Revoke all refresh tokens for a user
   * @param {string} userId - User ID
   */
  async revokeAllTokens(userId) {
    try {
      await this.prismaWrite.RefreshToken.updateMany({
        where: { userId },
        data: { revokedAt: new Date() },
      });

      logger.info(`All refresh tokens revoked for user: ${userId}`);
    } catch (error) {
      logger.error(`Error revoking tokens for user ${userId}:`, error);
      throw new Error("Token revocation failed");
    }
  }
}

module.exports = AuthService;
