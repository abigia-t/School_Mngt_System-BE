const crypto = require("crypto");
const Logger = require("../lib/logger");
const logger = new Logger("CSRF");

/**
 * CSRF token store (in-memory)
 * In production, this should be stored in Redis or database
 */
class CSRFTokenStore {
  constructor() {
    this.tokens = new Map();
    // Clean up expired tokens every 10 minutes
    this.cleanupInterval = setInterval(() => this.cleanup(), 10 * 60 * 1000);
  }

  /**
   * Generate a new CSRF token
   * @param {string} userId - User ID
   * @returns {string} - CSRF token
   */
  generateToken(userId) {
    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

    this.tokens.set(token, {
      userId,
      expiresAt,
      createdAt: Date.now(),
    });

    return token;
  }

  /**
   * Verify a CSRF token
   * @param {string} token - Token to verify
   * @param {string} userId - User ID
   * @returns {boolean} - True if valid
   */
  verifyToken(token, userId) {
    const data = this.tokens.get(token);

    if (!data) {
      return false;
    }

    // Check if token has expired
    if (Date.now() > data.expiresAt) {
      this.tokens.delete(token);
      return false;
    }

    // Check if token belongs to the user
    if (data.userId !== userId) {
      return false;
    }

    return true;
  }

  /**
   * Revoke a CSRF token
   * @param {string} token - Token to revoke
   */
  revokeToken(token) {
    this.tokens.delete(token);
  }

  /**
   * Revoke all tokens for a user
   * @param {string} userId - User ID
   */
  revokeUserTokens(userId) {
    for (const [token, data] of this.tokens.entries()) {
      if (data.userId === userId) {
        this.tokens.delete(token);
      }
    }
  }

  /**
   * Clean up expired tokens
   */
  cleanup() {
    const now = Date.now();
    for (const [token, data] of this.tokens.entries()) {
      if (now > data.expiresAt) {
        this.tokens.delete(token);
      }
    }
  }

  /**
   * Destroy the store
   */
  destroy() {
    clearInterval(this.cleanupInterval);
    this.tokens.clear();
  }
}

// Global CSRF token store
const csrfTokenStore = new CSRFTokenStore();

/**
 * Generate CSRF token middleware
 * Generates a new CSRF token for authenticated users
 */
const generateCSRFToken = (req, res, next) => {
  try {
    if (req._user) {
      const token = csrfTokenStore.generateToken(req._user.id);
      res.setHeader("X-CSRF-Token", token);
      req.csrfToken = token;
    }

    next();
  } catch (error) {
    logger.error("Error generating CSRF token", error);
    next();
  }
};

/**
 * Verify CSRF token middleware
 * Verifies CSRF token for state-changing requests
 */
const verifyCSRFToken = (req, res, next) => {
  try {
    // Skip CSRF verification for GET, HEAD, OPTIONS requests
    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
      return next();
    }

    // Skip CSRF verification for unauthenticated requests
    if (!req._user) {
      return next();
    }

    // Get CSRF token from headers or body
    const token = req.headers["x-csrf-token"] || req.body?.csrfToken;

    if (!token) {
      logger.warn("CSRF token missing", {
        userId: req._user.id,
        method: req.method,
        path: req.path,
      });

      return res.status(403).json({
        success: false,
        error: {
          code: "CSRF_TOKEN_MISSING",
          message: "CSRF token is required for this request",
        },
      });
    }

    // Verify CSRF token
    if (!csrfTokenStore.verifyToken(token, req._user.id)) {
      logger.warn("CSRF token verification failed", {
        userId: req._user.id,
        method: req.method,
        path: req.path,
      });

      return res.status(403).json({
        success: false,
        error: {
          code: "CSRF_TOKEN_INVALID",
          message: "Invalid or expired CSRF token",
        },
      });
    }

    // Token is valid, revoke it and generate a new one
    csrfTokenStore.revokeToken(token);
    const newToken = csrfTokenStore.generateToken(req._user.id);
    res.setHeader("X-CSRF-Token", newToken);
    req.csrfToken = newToken;

    next();
  } catch (error) {
    logger.error("Error verifying CSRF token", error);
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
 * Revoke CSRF tokens on logout
 * @param {string} userId - User ID
 */
const revokeCSRFTokensOnLogout = (userId) => {
  csrfTokenStore.revokeUserTokens(userId);
};

module.exports = {
  generateCSRFToken,
  verifyCSRFToken,
  revokeCSRFTokensOnLogout,
  csrfTokenStore,
};
