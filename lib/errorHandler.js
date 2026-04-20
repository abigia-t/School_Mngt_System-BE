const Logger = require("./logger");
const logger = new Logger("ErrorHandler");

/**
 * Custom error class
 */
class AppError extends Error {
  constructor(message, statusCode = 500, code = "INTERNAL_ERROR") {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.timestamp = new Date().toISOString();
  }
}

/**
 * Validation error class
 */
class ValidationError extends AppError {
  constructor(message, fields = {}) {
    super(message, 400, "VALIDATION_ERROR");
    this.fields = fields;
  }
}

/**
 * Authentication error class
 */
class AuthenticationError extends AppError {
  constructor(message = "Authentication failed") {
    super(message, 401, "AUTHENTICATION_ERROR");
  }
}

/**
 * Authorization error class
 */
class AuthorizationError extends AppError {
  constructor(message = "Access denied") {
    super(message, 403, "AUTHORIZATION_ERROR");
  }
}

/**
 * Not found error class
 */
class NotFoundError extends AppError {
  constructor(resource = "Resource") {
    super(`${resource} not found`, 404, "NOT_FOUND");
  }
}

/**
 * Conflict error class
 */
class ConflictError extends AppError {
  constructor(message = "Resource already exists") {
    super(message, 409, "CONFLICT");
  }
}

/**
 * Rate limit error class
 */
class RateLimitError extends AppError {
  constructor(message = "Too many requests") {
    super(message, 429, "RATE_LIMIT_EXCEEDED");
  }
}

/**
 * Format error response
 * @param {Error} error - Error object
 * @param {string} requestId - Request ID for tracking
 * @returns {Object} - Formatted error response
 */
const formatErrorResponse = (error, requestId = null) => {
  let statusCode = 500;
  let code = "INTERNAL_ERROR";
  let message = "Internal server error";
  let fields = null;

  if (error instanceof AppError) {
    statusCode = error.statusCode;
    code = error.code;
    message = error.message;

    if (error instanceof ValidationError) {
      fields = error.fields;
    }
  } else if (error instanceof SyntaxError) {
    statusCode = 400;
    code = "INVALID_JSON";
    message = "Invalid JSON in request body";
  } else if (error.name === "PrismaClientKnownRequestError") {
    statusCode = 400;
    code = "DATABASE_ERROR";
    message = "Database operation failed";
  } else if (error.name === "PrismaClientValidationError") {
    statusCode = 400;
    code = "VALIDATION_ERROR";
    message = "Invalid data provided";
  }

  const response = {
    success: false,
    error: {
      code,
      message,
      requestId,
      timestamp: new Date().toISOString(),
    },
  };

  if (fields) {
    response.error.fields = fields;
  }

  return { statusCode, response };
};

/**
 * Global error handling middleware
 * @param {Error} error - Error object
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const errorHandler = (error, req, res, next) => {
  const requestId = req.requestId || "unknown";

  // Log the error
  logger.error(error.message, error, {
    requestId,
    path: req.path,
    method: req.method,
    userEmail: req._user?.email || "anonymous",
  });

  // Format error response
  const { statusCode, response } = formatErrorResponse(error, requestId);

  // Send response
  res.status(statusCode).json(response);
};

/**
 * Async error wrapper
 * Wraps async route handlers to catch errors
 * @param {Function} fn - Async function to wrap
 * @returns {Function} - Wrapped function
 */
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * Validate request data
 * @param {Object} data - Data to validate
 * @param {Object} schema - Joi schema
 * @returns {Object} - Validated data or throws ValidationError
 */
const validateRequest = (data, schema) => {
  const { error, value } = schema.validate(data, {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    const fields = {};
    error.details.forEach((detail) => {
      fields[detail.path.join(".")] = detail.message;
    });

    throw new ValidationError("Validation failed", fields);
  }

  return value;
};

module.exports = {
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  formatErrorResponse,
  errorHandler,
  asyncHandler,
  validateRequest,
};
