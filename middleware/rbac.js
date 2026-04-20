/**
 * Role-Based Access Control (RBAC) Middleware
 * Validates user roles and permissions for protected routes
 */

/**
 * Require authentication middleware
 * Verifies that user is authenticated (has valid token)
 */
const requireAuth = (req, res, next) => {
  try {
    if (!req._user) {
      return res.status(401).json({
        success: false,
        error: {
          code: "AUTHENTICATION_REQUIRED",
          message: "Authentication required. Please login.",
        },
      });
    }

    next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Internal server error",
      },
    });
  }
};

/**
 * Require specific role(s) middleware
 * Validates that user has one of the required roles
 * @param {...string} allowedRoles - Roles that are allowed to access this route
 * @returns {Function} Express middleware function
 */
const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    try {
      // First check if user is authenticated
      if (!req._user) {
        return res.status(401).json({
          success: false,
          error: {
            code: "AUTHENTICATION_REQUIRED",
            message: "Authentication required. Please login.",
          },
        });
      }

      // Check if user's role is in allowed roles
      if (!allowedRoles.includes(req._user.role)) {
        return res.status(403).json({
          success: false,
          error: {
            code: "FORBIDDEN",
            message: `Access denied. Required role(s): ${allowedRoles.join(", ")}. Your role: ${req._user.role}`,
          },
        });
      }

      next();
    } catch (error) {
      console.error("Error in RBAC middleware:", error);
      return res.status(500).json({
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Internal server error",
        },
      });
    }
  };
};

/**
 * Require multiple roles (user must have ALL roles)
 * @param {...string} requiredRoles - All roles required
 * @returns {Function} Express middleware function
 */
const requireAllRoles = (...requiredRoles) => {
  return (req, res, next) => {
    try {
      if (!req._user) {
        return res.status(401).json({
          success: false,
          error: {
            code: "AUTHENTICATION_REQUIRED",
            message: "Authentication required. Please login.",
          },
        });
      }

      const hasAllRoles = requiredRoles.every((role) => req._user.role === role);

      if (!hasAllRoles) {
        return res.status(403).json({
          success: false,
          error: {
            code: "FORBIDDEN",
            message: `Access denied. Required all roles: ${requiredRoles.join(", ")}. Your role: ${req._user.role}`,
          },
        });
      }

      next();
    } catch (error) {
      console.error("Error in RBAC middleware:", error);
      return res.status(500).json({
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Internal server error",
        },
      });
    }
  };
};

/**
 * Check if user is admin
 * @returns {Function} Express middleware function
 */
const isAdmin = requireRole("ADMIN");

/**
 * Check if user is teacher
 * @returns {Function} Express middleware function
 */
const isTeacher = requireRole("TEACHER");

/**
 * Check if user is parent
 * @returns {Function} Express middleware function
 */
const isParent = requireRole("PARENT");

/**
 * Check if user is student
 * @returns {Function} Express middleware function
 */
const isStudent = requireRole("STUDENT");

/**
 * Check if user is admin or teacher
 * @returns {Function} Express middleware function
 */
const isAdminOrTeacher = requireRole("ADMIN", "TEACHER");

/**
 * Check if user is admin or parent
 * @returns {Function} Express middleware function
 */
const isAdminOrParent = requireRole("ADMIN", "PARENT");

/**
 * Check if user is admin or student
 * @returns {Function} Express middleware function
 */
const isAdminOrStudent = requireRole("ADMIN", "STUDENT");

/**
 * Validate user owns the resource
 * Checks if the user ID in the request matches the authenticated user's ID
 * @param {string} paramName - Name of the URL parameter containing the user ID
 * @returns {Function} Express middleware function
 */
const validateOwnership = (paramName = "userId") => {
  return (req, res, next) => {
    try {
      if (!req._user) {
        return res.status(401).json({
          success: false,
          error: {
            code: "AUTHENTICATION_REQUIRED",
            message: "Authentication required. Please login.",
          },
        });
      }

      const resourceUserId = parseInt(req.params[paramName], 10);
      const authenticatedUserId = req._user.id;

      // Allow if user is admin or owns the resource
      if (req._user.role === "ADMIN" || resourceUserId === authenticatedUserId) {
        return next();
      }

      return res.status(403).json({
        success: false,
        error: {
          code: "FORBIDDEN",
          message: "You do not have permission to access this resource",
        },
      });
    } catch (error) {
      console.error("Error in ownership validation:", error);
      return res.status(500).json({
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Internal server error",
        },
      });
    }
  };
};

module.exports = {
  requireAuth,
  requireRole,
  requireAllRoles,
  isAdmin,
  isTeacher,
  isParent,
  isStudent,
  isAdminOrTeacher,
  isAdminOrParent,
  isAdminOrStudent,
  validateOwnership,
};
