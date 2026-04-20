const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const ACCESS_TOKEN_EXPIRY = "15m"; // 15 minutes
const REFRESH_TOKEN_EXPIRY = "7d"; // 7 days

/**
 * Generate access token
 * @param {Object} payload - Token payload
 * @param {string} secret - JWT secret key
 * @returns {string} - Signed JWT token
 */
const generateAccessToken = (payload, secret) => {
  try {
    if (!secret || secret.length < 32) {
      throw new Error("JWT secret must be at least 32 characters long");
    }

    const token = jwt.sign(payload, secret, {
      expiresIn: ACCESS_TOKEN_EXPIRY,
      algorithm: "HS256",
    });

    return token;
  } catch (error) {
    throw new Error(`Failed to generate access token: ${error.message}`);
  }
};

/**
 * Generate refresh token
 * @param {Object} payload - Token payload
 * @param {string} secret - JWT secret key
 * @returns {string} - Signed JWT token
 */
const generateRefreshToken = (payload, secret) => {
  try {
    if (!secret || secret.length < 32) {
      throw new Error("JWT secret must be at least 32 characters long");
    }

    const token = jwt.sign(payload, secret, {
      expiresIn: REFRESH_TOKEN_EXPIRY,
      algorithm: "HS256",
    });

    return token;
  } catch (error) {
    throw new Error(`Failed to generate refresh token: ${error.message}`);
  }
};

/**
 * Verify and decode token
 * @param {string} token - JWT token to verify
 * @param {string} secret - JWT secret key
 * @returns {Object} - Decoded token payload
 */
const verifyToken = (token, secret) => {
  try {
    if (!token) {
      throw new Error("Token is required");
    }

    if (!secret) {
      throw new Error("Secret is required");
    }

    const decoded = jwt.verify(token, secret, {
      algorithms: ["HS256"],
    });

    return decoded;
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      throw new Error("Token has expired");
    }
    if (error.name === "JsonWebTokenError") {
      throw new Error("Invalid token");
    }
    throw new Error(`Token verification failed: ${error.message}`);
  }
};

/**
 * Decode token without verification (for debugging)
 * @param {string} token - JWT token to decode
 * @returns {Object} - Decoded token payload
 */
const decodeToken = (token) => {
  try {
    if (!token) {
      throw new Error("Token is required");
    }

    const decoded = jwt.decode(token);
    return decoded;
  } catch (error) {
    throw new Error(`Token decoding failed: ${error.message}`);
  }
};

/**
 * Generate token expiry date
 * @param {string} expiryTime - Expiry time (e.g., "7d", "24h")
 * @returns {Date} - Expiry date
 */
const getTokenExpiryDate = (expiryTime = REFRESH_TOKEN_EXPIRY) => {
  const now = new Date();
  const timeUnits = {
    m: 60 * 1000, // minutes
    h: 60 * 60 * 1000, // hours
    d: 24 * 60 * 60 * 1000, // days
  };

  const match = expiryTime.match(/^(\d+)([mhd])$/);
  if (!match) {
    throw new Error("Invalid expiry time format. Use format like '7d', '24h', '30m'");
  }

  const [, value, unit] = match;
  const milliseconds = parseInt(value) * timeUnits[unit];

  return new Date(now.getTime() + milliseconds);
};

/**
 * Generate a random token string for database storage
 * @returns {string} - Random token string
 */
const generateRandomToken = () => {
  return crypto.randomBytes(32).toString("hex");
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyToken,
  decodeToken,
  getTokenExpiryDate,
  generateRandomToken,
  ACCESS_TOKEN_EXPIRY,
  REFRESH_TOKEN_EXPIRY,
};
