/**
 * CORS (Cross-Origin Resource Sharing) Configuration
 * Defines allowed origins, methods, and headers for cross-origin requests
 */

/**
 * Get allowed origins based on environment
 * @returns {Array<string>} - Array of allowed origins
 */
const getAllowedOrigins = () => {
  const allowedOrigins = [];

  // Development environment
  if (process.env.NODE_ENV === "development") {
    allowedOrigins.push(
      "http://localhost:3000",
      "http://localhost:3001",
      "http://127.0.0.1:3000",
      "http://127.0.0.1:3001"
    );
  }

  // Staging environment
  if (process.env.NODE_ENV === "staging") {
    allowedOrigins.push(
      process.env.STAGING_FRONTEND_URL || "https://staging.example.com"
    );
  }

  // Production environment
  if (process.env.NODE_ENV === "production") {
    allowedOrigins.push(
      process.env.PRODUCTION_FRONTEND_URL || "https://example.com"
    );
  }

  // Add custom origins from environment variable
  if (process.env.CORS_ORIGINS) {
    const customOrigins = process.env.CORS_ORIGINS.split(",").map((o) =>
      o.trim()
    );
    allowedOrigins.push(...customOrigins);
  }

  return allowedOrigins;
};

/**
 * CORS options for Express
 */
const corsOptions = {
  origin: (origin, callback) => {
    const allowedOrigins = getAllowedOrigins();
    
    console.log("🌐 [CORS] Request origin:", origin);
    console.log("🌐 [CORS] Allowed origins:", allowedOrigins);

    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) {
      console.log("✓ [CORS] No origin header - allowing request");
      return callback(null, true);
    }

    if (allowedOrigins.includes(origin)) {
      console.log("✓ [CORS] Origin allowed:", origin);
      callback(null, true);
    } else {
      console.log("✗ [CORS] Origin NOT allowed:", origin);
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true, // Allow credentials (cookies, authorization headers)
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-CSRF-Token",
    "X-Request-ID",
  ],
  exposedHeaders: [
    "X-RateLimit-Limit",
    "X-RateLimit-Remaining",
    "X-RateLimit-Reset",
    "X-CSRF-Token",
    "X-Request-ID",
    "Retry-After",
  ],
  maxAge: 86400, // 24 hours
  optionsSuccessStatus: 200,
  preflightContinue: false,
};

/**
 * Validate CORS configuration
 * Ensures that CORS is properly configured for the environment
 */
const validateCORSConfig = () => {
  const allowedOrigins = getAllowedOrigins();

  if (allowedOrigins.length === 0) {
    console.warn(
      "WARNING: No CORS origins configured. Cross-origin requests will be rejected."
    );
  }

  if (process.env.NODE_ENV === "production") {
    if (allowedOrigins.includes("*")) {
      throw new Error(
        "SECURITY ERROR: Wildcard CORS origin (*) is not allowed in production"
      );
    }

    if (!process.env.PRODUCTION_FRONTEND_URL) {
      console.warn(
        "WARNING: PRODUCTION_FRONTEND_URL not set. Using default production URL."
      );
    }
  }
};

module.exports = {
  getAllowedOrigins,
  corsOptions,
  validateCORSConfig,
};
