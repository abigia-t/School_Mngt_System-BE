/**
 * Password Generator Utility
 * Generates secure temporary passwords
 */

const crypto = require('crypto');

/**
 * Generate a secure temporary password
 * @param {number} length - Password length (default: 12)
 * @returns {string} - Generated password
 */
function generateTemporaryPassword(length = 12) {
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const lowercase = 'abcdefghijklmnopqrstuvwxyz';
  const numbers = '0123456789';
  const symbols = '!@#$%^&*';

  const allChars = uppercase + lowercase + numbers + symbols;

  let password = '';

  // Ensure at least one character from each category
  password += uppercase[Math.floor(Math.random() * uppercase.length)];
  password += lowercase[Math.floor(Math.random() * lowercase.length)];
  password += numbers[Math.floor(Math.random() * numbers.length)];
  password += symbols[Math.floor(Math.random() * symbols.length)];

  // Fill the rest randomly
  for (let i = password.length; i < length; i++) {
    password += allChars[Math.floor(Math.random() * allChars.length)];
  }

  // Shuffle the password
  return password
    .split('')
    .sort(() => Math.random() - 0.5)
    .join('');
}

/**
 * Validate password strength
 * @param {string} password - Password to validate
 * @returns {Object} - Validation result
 */
function validatePasswordStrength(password) {
  const result = {
    isStrong: true,
    errors: [],
    score: 0,
  };

  // Check minimum length
  if (password.length < 8) {
    result.errors.push('Password must be at least 8 characters long');
    result.isStrong = false;
  } else {
    result.score += 20;
  }

  // Check for uppercase
  if (!/[A-Z]/.test(password)) {
    result.errors.push('Password must contain at least one uppercase letter');
    result.isStrong = false;
  } else {
    result.score += 20;
  }

  // Check for lowercase
  if (!/[a-z]/.test(password)) {
    result.errors.push('Password must contain at least one lowercase letter');
    result.isStrong = false;
  } else {
    result.score += 20;
  }

  // Check for numbers
  if (!/[0-9]/.test(password)) {
    result.errors.push('Password must contain at least one number');
    result.isStrong = false;
  } else {
    result.score += 20;
  }

  // Check for special characters
  if (!/[!@#$%^&*]/.test(password)) {
    result.errors.push('Password must contain at least one special character (!@#$%^&*)');
    result.isStrong = false;
  } else {
    result.score += 20;
  }

  return result;
}

module.exports = {
  generateTemporaryPassword,
  validatePasswordStrength,
};
