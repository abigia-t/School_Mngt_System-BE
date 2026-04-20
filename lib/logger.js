const fs = require("fs");
const path = require("path");

// Log levels
const LOG_LEVELS = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3,
};

// Get current log level from environment
const CURRENT_LOG_LEVEL = LOG_LEVELS[process.env.LOG_LEVEL || "INFO"];

// Ensure logs directory exists
const logsDir = path.join(__dirname, "../logs");
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

/**
 * Mask sensitive fields in objects
 * @param {Object} obj - Object to mask
 * @returns {Object} - Object with sensitive fields masked
 */
const maskSensitiveData = (obj) => {
  if (!obj || typeof obj !== "object") {
    return obj;
  }

  const sensitiveFields = [
    "password",
    "token",
    "accessToken",
    "refreshToken",
    "apiKey",
    "secret",
    "creditCard",
    "ssn",
  ];

  const masked = JSON.parse(JSON.stringify(obj));

  const maskObject = (o) => {
    for (const key in o) {
      if (sensitiveFields.some((field) => key.toLowerCase().includes(field.toLowerCase()))) {
        o[key] = "***MASKED***";
      } else if (typeof o[key] === "object" && o[key] !== null) {
        maskObject(o[key]);
      }
    }
  };

  maskObject(masked);
  return masked;
};

/**
 * Format log message
 * @param {string} level - Log level
 * @param {string} message - Log message
 * @param {Object} meta - Additional metadata
 * @returns {Object} - Formatted log object
 */
const formatLog = (level, message, meta = {}) => {
  return {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...meta,
  };
};

/**
 * Write log to file
 * @param {string} level - Log level
 * @param {Object} logObject - Log object
 */
const writeToFile = (level, logObject) => {
  const logFile = path.join(logsDir, `${level.toLowerCase()}.log`);
  const logLine = JSON.stringify(logObject) + "\n";

  fs.appendFile(logFile, logLine, (err) => {
    if (err) {
      console.error("Error writing to log file:", err);
    }
  });
};

/**
 * Logger class
 */
class Logger {
  constructor(context = "App") {
    this.context = context;
  }

  /**
   * Log debug message
   * @param {string} message - Log message
   * @param {Object} meta - Additional metadata
   */
  debug(message, meta = {}) {
    if (CURRENT_LOG_LEVEL <= LOG_LEVELS.DEBUG) {
      const logObject = formatLog("DEBUG", message, {
        context: this.context,
        ...maskSensitiveData(meta),
      });

      console.log("[DEBUG]", logObject.message, logObject);
      writeToFile("debug", logObject);
    }
  }

  /**
   * Log info message
   * @param {string} message - Log message
   * @param {Object} meta - Additional metadata
   */
  info(message, meta = {}) {
    if (CURRENT_LOG_LEVEL <= LOG_LEVELS.INFO) {
      const logObject = formatLog("INFO", message, {
        context: this.context,
        ...maskSensitiveData(meta),
      });

      console.log("[INFO]", logObject.message, logObject);
      writeToFile("info", logObject);
    }
  }

  /**
   * Log warning message
   * @param {string} message - Log message
   * @param {Object} meta - Additional metadata
   */
  warn(message, meta = {}) {
    if (CURRENT_LOG_LEVEL <= LOG_LEVELS.WARN) {
      const logObject = formatLog("WARN", message, {
        context: this.context,
        ...maskSensitiveData(meta),
      });

      console.warn("[WARN]", logObject.message, logObject);
      writeToFile("warn", logObject);
    }
  }

  /**
   * Log error message
   * @param {string} message - Log message
   * @param {Error} error - Error object
   * @param {Object} meta - Additional metadata
   */
  error(message, error = null, meta = {}) {
    if (CURRENT_LOG_LEVEL <= LOG_LEVELS.ERROR) {
      const logObject = formatLog("ERROR", message, {
        context: this.context,
        error: error ? {
          message: error.message,
          stack: error.stack,
          name: error.name,
        } : null,
        ...maskSensitiveData(meta),
      });

      console.error("[ERROR]", logObject.message, logObject);
      writeToFile("error", logObject);
    }
  }

  /**
   * Log HTTP request
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   * @param {number} duration - Request duration in ms
   */
  logRequest(req, res, duration) {
    const logObject = formatLog("INFO", "HTTP Request", {
      context: this.context,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      userEmail: req._user?.email || "anonymous",
      userRole: req._user?.role || "none",
      ip: req.ip,
      requestId: req.requestId,
    });

    if (CURRENT_LOG_LEVEL <= LOG_LEVELS.INFO) {
      console.log("[HTTP]", logObject.message, logObject);
      writeToFile("http", logObject);
    }
  }

  /**
   * Log audit event
   * @param {string} action - Action performed
   * @param {Object} meta - Additional metadata
   */
  audit(action, meta = {}) {
    const logObject = formatLog("INFO", `AUDIT: ${action}`, {
      context: this.context,
      action,
      userEmail: meta.userEmail || "system",
      userRole: meta.userRole || "system",
      timestamp: new Date().toISOString(),
      ...maskSensitiveData(meta),
    });

    console.log("[AUDIT]", logObject.message, logObject);
    writeToFile("audit", logObject);
  }
}

module.exports = Logger;
