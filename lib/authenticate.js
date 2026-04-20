// Load Module Dependencies
const unless = require("express-unless");
const jwt = require("jsonwebtoken");
const { verifyToken } = require("./jwt");

module.exports = function authenticate(opts) {
  const Authmiddleware = async function middleware(req, res, next) {
    try {
      // Try to get token from Authorization header first
      let token = null;
      const authorization = req.get("Authorization");

      if (authorization) {
        const authParts = authorization.split(" ");

        if (authParts[0] !== "Bearer" || !authParts[1]) {
          return res.status(401).json({
            success: false,
            error: {
              code: "INVALID_AUTH_HEADER",
              message: "Invalid Authorization header format. Use: Bearer <token>",
            },
          });
        }

        token = authParts[1];
      } else if (req.cookies && req.cookies.accessToken) {
        // Fall back to cookie if no Authorization header
        token = req.cookies.accessToken;
      }

      if (!token) {
        return res.status(401).json({
          success: false,
          error: {
            code: "AUTHENTICATION_REQUIRED",
            message: "Authentication required. Please provide a valid token.",
          },
        });
      }

      // Verify token
      const decoded = verifyToken(token, process.env.JWT_SECRET_KEY);

      // Get user from database
      const user = await req.prismaRead.User.findUnique({
        where: {
          id: decoded.userId,
        },
      });

      if (!user) {
        return res.status(401).json({
          success: false,
          error: {
            code: "USER_NOT_FOUND",
            message: "User not found",
          },
        });
      }

      if (user.isDeleted) {
        return res.status(401).json({
          success: false,
          error: {
            code: "USER_DELETED",
            message: "User account has been deleted",
          },
        });
      }

      // Attach user to request
      req._user = {
        id: user.id,
        email: user.email,
        role: user.role,
        isDeleted: user.isDeleted,
      };

      next();
    } catch (error) {
      console.error("Authentication error:", error);

      if (error.message === "Token has expired") {
        return res.status(401).json({
          success: false,
          error: {
            code: "TOKEN_EXPIRED",
            message: "Token has expired. Please refresh your token.",
          },
        });
      }

      if (error.message === "Invalid token") {
        return res.status(401).json({
          success: false,
          error: {
            code: "INVALID_TOKEN",
            message: "Invalid token",
          },
        });
      }

      return res.status(401).json({
        success: false,
        error: {
          code: "AUTHENTICATION_ERROR",
          message: "Authentication failed",
        },
      });
    }
  };

  Authmiddleware.unless = unless;

  return Authmiddleware;
};
