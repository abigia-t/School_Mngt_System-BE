const { v4: uuidv4 } = require("uuid");

/**
 * Request ID middleware
 * Generates a unique request ID for tracking requests through logs
 */
const requestIdMiddleware = (req, res, next) => {
  // Check if request ID already exists (from upstream proxy)
  const requestId = req.headers["x-request-id"] || uuidv4();

  // Attach request ID to request object
  req.requestId = requestId;

  // Add request ID to response headers
  res.setHeader("X-Request-ID", requestId);

  next();
};

module.exports = requestIdMiddleware;
