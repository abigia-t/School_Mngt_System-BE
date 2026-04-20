const bcrypt = require("bcrypt");

const BCRYPT_COST_FACTOR = 12;

/**
 * Hash a password using bcrypt
 * @param {string} password - Plain text password to hash
 * @returns {Promise<string>} - Hashed password
 * @throws {Error} - If hashing fails
 */
const hashPassword = async (password) => {
  try {
    if (!password || typeof password !== "string") {
      throw new Error("Password must be a non-empty string");
    }

    const hashedPassword = await bcrypt.hash(password, BCRYPT_COST_FACTOR);
    return hashedPassword;
  } catch (error) {
    throw new Error(`Password hashing failed: ${error.message}`);
  }
};

/**
 * Compare a plain text password with a bcrypt hash
 * @param {string} password - Plain text password to compare
 * @param {string} hash - Bcrypt hash to compare against
 * @returns {Promise<boolean>} - True if password matches hash, false otherwise
 * @throws {Error} - If comparison fails
 */
const comparePassword = async (password, hash) => {
  try {
    if (!password || typeof password !== "string") {
      throw new Error("Password must be a non-empty string");
    }

    if (!hash || typeof hash !== "string") {
      throw new Error("Hash must be a non-empty string");
    }

    const isMatch = await bcrypt.compare(password, hash);
    return isMatch;
  } catch (error) {
    throw new Error(`Password comparison failed: ${error.message}`);
  }
};

module.exports = {
  hashPassword,
  comparePassword,
};
