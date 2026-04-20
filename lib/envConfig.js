/**
 * Environment Configuration Management
 * Validates and manages environment variables
 */

/**
 * Required environment variables
 */
const REQUIRED_ENV_VARS = [
  "DATABASE_URL",
  "JWT_SECRET_KEY",
  "NODE_ENV",
];

/**
 * Optional environment variables with defaults
 */
const OPTIONAL_ENV_VARS = {
  LOG_LEVEL: "INFO",
  NODE_ENV: "development",
  PORT: "14217",
  CORS_ORIGINS: "http://localhost:3000",
  REFRESH_TOKEN_SECRET: process.env.JWT_SECRET_KEY || "default-secret",
};

/**
 * Validate environment variables
 * Ensures all required variables are set and have valid values
 * @throws {Error} - If validation fails
 */
const validateEnvironment = () => {
  const errors = [];

  // Check required variables
  REQUIRED_ENV_VARS.forEach((varName) => {
    if (!process.env[varName]) {
      errors.push(`Missing required environment variable: ${varName}`);
    }
  });

  // Validate JWT_SECRET_KEY length
  if (process.env.JWT_SECRET_KEY && process.env.JWT_SECRET_KEY.length < 32) {
    errors.push(
      "JWT_SECRET_KEY must be at least 32 characters long for security"
    );
  }

  // Validate NODE_ENV
  const validNodeEnvs = ["development", "staging", "production"];
  if (
    process.env.NODE_ENV &&
    !validNodeEnvs.includes(process.env.NODE_ENV)
  ) {
    errors.push(
      `NODE_ENV must be one of: ${validNodeEnvs.join(", ")}. Got: ${process.env.NODE_ENV}`
    );
  }

  // Validate LOG_LEVEL
  const validLogLevels = ["DEBUG", "INFO", "WARN", "ERROR"];
  if (
    process.env.LOG_LEVEL &&
    !validLogLevels.includes(process.env.LOG_LEVEL)
  ) {
    errors.push(
      `LOG_LEVEL must be one of: ${validLogLevels.join(", ")}. Got: ${process.env.LOG_LEVEL}`
    );
  }

  // Production-specific validations
  if (process.env.NODE_ENV === "production") {
    if (!process.env.PRODUCTION_FRONTEND_URL) {
      errors.push(
        "PRODUCTION_FRONTEND_URL is required in production environment"
      );
    }

    if (process.env.CORS_ORIGINS === "*") {
      errors.push(
        "CORS_ORIGINS cannot be '*' (wildcard) in production environment"
      );
    }
  }

  if (errors.length > 0) {
    console.error("Environment Configuration Errors:");
    errors.forEach((error) => console.error(`  - ${error}`));
    throw new Error("Environment configuration validation failed");
  }

  console.log("✓ Environment configuration validated successfully");
};

/**
 * Get environment configuration
 * @returns {Object} - Configuration object
 */
const getConfig = () => {
  return {
    // Database
    database: {
      url: process.env.DATABASE_URL,
    },

    // JWT
    jwt: {
      secret: process.env.JWT_SECRET_KEY,
      refreshSecret: process.env.REFRESH_TOKEN_SECRET || process.env.JWT_SECRET_KEY,
      accessTokenExpiry: "15m",
      refreshTokenExpiry: "7d",
    },

    // Server
    server: {
      port: parseInt(process.env.PORT || "14217", 10),
      nodeEnv: process.env.NODE_ENV || "development",
      isDevelopment: process.env.NODE_ENV === "development",
      isProduction: process.env.NODE_ENV === "production",
      isStaging: process.env.NODE_ENV === "staging",
    },

    // Logging
    logging: {
      level: process.env.LOG_LEVEL || "INFO",
    },

    // CORS
    cors: {
      origins: process.env.CORS_ORIGINS || "http://localhost:3000",
      productionUrl: process.env.PRODUCTION_FRONTEND_URL,
      stagingUrl: process.env.STAGING_FRONTEND_URL,
    },

    // Security
    security: {
      bcryptCostFactor: 12,
      maxLoginAttempts: 5,
      loginLockoutDuration: 15 * 60 * 1000, // 15 minutes
      sessionTimeout: 24 * 60 * 60 * 1000, // 24 hours
    },

    // Rate Limiting
    rateLimit: {
      windowMs: 60 * 1000, // 1 minute
      maxRequests: 100,
      loginWindowMs: 15 * 60 * 1000, // 15 minutes
      loginMaxRequests: 5,
    },
  };
};

/**
 * Print configuration summary (without sensitive data)
 */
const printConfigSummary = () => {
  const config = getConfig();

  console.log("\n=== Configuration Summary ===");
  console.log(`Environment: ${config.server.nodeEnv}`);
  console.log(`Port: ${config.server.port}`);
  console.log(`Log Level: ${config.logging.level}`);
  console.log(`CORS Origins: ${config.cors.origins}`);
  console.log(`Database: ${config.database.url ? "Configured" : "NOT SET"}`);
  console.log(`JWT Secret: ${config.jwt.secret ? "Configured" : "NOT SET"}`);
  console.log("=============================\n");
};

module.exports = {
  validateEnvironment,
  getConfig,
  printConfigSummary,
  REQUIRED_ENV_VARS,
  OPTIONAL_ENV_VARS,
};
