const { RateLimitError } = require("../lib/errorHandler");
const Logger = require("../lib/logger");
const logger = new Logger("RateLimiter");

/**
 * In-memory rate limit store
 * In production, this should be replaced with Redis
 */
class RateLimitStore {
  constructor() {
    this.store = new Map();
    // Clean up expired entries every 5 minutes
    this.cleanupInterval = setInterval(() => this.cleanup(), 5 * 60 * 1000);
  }

  /**
   * Get rate limit data for a key
   * @param {string} key - Rate limit key (user ID or IP)
   * @returns {Object} - Rate limit data
   */
  get(key) {
    return this.store.get(key);
  }

  /**
   * Set rate limit data for a key
   * @param {string} key - Rate limit key
   * @param {Object} data - Rate limit data
   */
  set(key, data) {
    this.store.set(key, data);
  }

  /**
   * Increment request count for a key
   * @param {string} key - Rate limit key
   * @param {number} windowMs - Time window in milliseconds
   * @param {number} maxRequests - Maximum requests allowed
   * @returns {Object} - Updated rate limit data
   */
  increment(key, windowMs, maxRequests) {
    const now = Date.now();
    let data = this.store.get(key);

    if (!data || now > data.resetTime) {
      // Create new window
      data = {
        count: 1,
        resetTime: now + windowMs,
        firstRequestTime: now,
      };
    } else {
      // Increment existing window
      data.count += 1;
    }

    this.store.set(key, data);
    return data;
  }

  /**
   * Clean up expired entries
   */
  cleanup() {
    const now = Date.now();
    for (const [key, data] of this.store.entries()) {
      if (now > data.resetTime) {
        this.store.delete(key);
      }
    }
  }

  /**
   * Destroy the store
   */
  destroy() {
    clearInterval(this.cleanupInterval);
    this.store.clear();
  }
}

// Global rate limit store
const rateLimitStore = new RateLimitStore();

/**
 * Generic rate limiter middleware
 * @param {Object} options - Configuration options
 * @returns {Function} - Express middleware
 */
const createRateLimiter = (options = {}) => {
  const {
    windowMs = 60 * 1000, // 1 minute
    maxRequests = 100,
    keyGenerator = (req) => req.ip,
    skip = () => false,
    message = "Too many requests, please try again later",
  } = options;

  return (req, res, next) => {
    try {
      // Skip rate limiting if condition is met
      if (skip(req)) {
        return next();
      }

      const key = keyGenerator(req);
      const data = rateLimitStore.increment(key, windowMs, maxRequests);

      // Set rate limit headers
      res.setHeader("X-RateLimit-Limit", maxRequests);
      res.setHeader("X-RateLimit-Remaining", Math.max(0, maxRequests - data.count));
      res.setHeader("X-RateLimit-Reset", new Date(data.resetTime).toISOString());

      // Check if limit exceeded
      if (data.count > maxRequests) {
        const retryAfter = Math.ceil((data.resetTime - Date.now()) / 1000);
        res.setHeader("Retry-After", retryAfter);

        logger.warn("Rate limit exceeded", {
          key,
          count: data.count,
          maxRequests,
          retryAfter,
        });

        return res.status(429).json({
          success: false,
          error: {
            code: "RATE_LIMIT_EXCEEDED",
            message,
            retryAfter,
          },
        });
      }

      next();
    } catch (error) {
      logger.error("Error in rate limiter", error);
      next();
    }
  };
};

/**
 * Login rate limiter
 * 5 attempts per 15 minutes per user/IP
 */
const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 5,
  keyGenerator: (req) => {
    // Use email if provided, otherwise use IP
    return req.body?.email || req.ip;
  },
  message: "Too many login attempts. Please try again later.",
});

/**
 * General API rate limiter
 * 100 requests per minute per user/IP
 */
const apiLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 100,
  keyGenerator: (req) => {
    // Use user ID if authenticated, otherwise use IP
    return req._user?.id ? `user-${req._user.id}` : req.ip;
  },
  message: "Too many requests. Please try again later.",
});

/**
 * Strict rate limiter for sensitive endpoints
 * 10 requests per minute per user/IP
 */
const strictLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 10,
  keyGenerator: (req) => {
    return req._user?.id ? `user-${req._user.id}` : req.ip;
  },
  message: "Too many requests to this endpoint. Please try again later.",
});

/**
 * Create custom rate limiter
 * @param {number} maxRequests - Maximum requests
 * @param {number} windowMs - Time window in milliseconds
 * @returns {Function} - Express middleware
 */
const createCustomLimiter = (maxRequests, windowMs) => {
  return createRateLimiter({
    windowMs,
    maxRequests,
    keyGenerator: (req) => {
      return req._user?.id ? `user-${req._user.id}` : req.ip;
    },
  });
};

module.exports = {
  createRateLimiter,
  loginLimiter,
  apiLimiter,
  strictLimiter,
  createCustomLimiter,
  rateLimitStore,
};
