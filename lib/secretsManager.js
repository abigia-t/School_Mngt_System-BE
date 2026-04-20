/**
 * Secrets Management
 * Handles secure storage and retrieval of sensitive configuration
 */

const Logger = require("./logger");
const logger = new Logger("SecretsManager");

/**
 * Secrets Manager
 * Provides centralized management of sensitive configuration values
 */
class SecretsManager {
  constructor() {
    this.secrets = new Map();
    this.initialized = false;
  }

  /**
   * Initialize secrets from environment variables
   * Validates that all required secrets are present
   */
  initialize() {
    try {
      // Required secrets
      const requiredSecrets = [
        "JWT_SECRET_KEY",
        "DATABASE_URL",
      ];

      // Optional secrets with defaults
      const optionalSecrets = {
        REFRESH_TOKEN_SECRET: process.env.JWT_SECRET_KEY,
        ENCRYPTION_KEY: process.env.ENCRYPTION_KEY || this.generateEncryptionKey(),
      };

      // Validate required secrets
      for (const secret of requiredSecrets) {
        if (!process.env[secret]) {
          throw new Error(`Required secret not found: ${secret}`);
        }
        this.secrets.set(secret, process.env[secret]);
      }

      // Set optional secrets
      for (const [key, value] of Object.entries(optionalSecrets)) {
        this.secrets.set(key, value);
      }

      this.initialized = true;
      logger.info("Secrets manager initialized successfully");
    } catch (error) {
      logger.error("Failed to initialize secrets manager:", error);
      throw error;
    }
  }

  /**
   * Get a secret by key
   * @param {string} key - Secret key
   * @returns {string} - Secret value
   */
  getSecret(key) {
    if (!this.initialized) {
      throw new Error("Secrets manager not initialized");
    }

    const secret = this.secrets.get(key);
    if (!secret) {
      logger.warn(`Secret not found: ${key}`);
      throw new Error(`Secret not found: ${key}`);
    }

    return secret;
  }

  /**
   * Check if a secret exists
   * @param {string} key - Secret key
   * @returns {boolean} - True if secret exists
   */
  hasSecret(key) {
    return this.secrets.has(key);
  }

  /**
   * Validate secret strength
   * @param {string} secret - Secret value
   * @param {number} minLength - Minimum length (default: 32)
   * @returns {boolean} - True if secret meets requirements
   */
  validateSecretStrength(secret, minLength = 32) {
    if (!secret || secret.length < minLength) {
      return false;
    }

    // Check for variety of characters
    const hasUppercase = /[A-Z]/.test(secret);
    const hasLowercase = /[a-z]/.test(secret);
    const hasNumbers = /[0-9]/.test(secret);
    const hasSpecialChars = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(secret);

    return hasUppercase && hasLowercase && hasNumbers && hasSpecialChars;
  }

  /**
   * Generate a random encryption key
   * @returns {string} - Random encryption key
   */
  generateEncryptionKey() {
    const crypto = require("crypto");
    return crypto.randomBytes(32).toString("hex");
  }

  /**
   * Rotate a secret (for future implementation)
   * @param {string} key - Secret key
   * @param {string} newValue - New secret value
   */
  rotateSecret(key, newValue) {
    if (!this.validateSecretStrength(newValue)) {
      throw new Error("New secret does not meet strength requirements");
    }

    this.secrets.set(key, newValue);
    logger.info(`Secret rotated: ${key}`);
  }

  /**
   * Get all secret keys (for debugging, never log values)
   * @returns {Array} - Array of secret keys
   */
  getSecretKeys() {
    return Array.from(this.secrets.keys());
  }

  /**
   * Print secrets summary (for debugging, never logs actual values)
   */
  printSecretsSummary() {
    const keys = this.getSecretKeys();
    logger.info("Secrets Summary:");
    keys.forEach((key) => {
      logger.info(`  - ${key}: [REDACTED]`);
    });
  }
}

// Create singleton instance
const secretsManager = new SecretsManager();

module.exports = secretsManager;
