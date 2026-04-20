const Joi = require("joi");
const validator = require("validator");

/**
 * Custom Joi schemas for common validations
 */
const schemas = {
  // Email validation (RFC 5322)
  email: Joi.string()
    .email({ tlds: { allow: false } })
    .lowercase()
    .trim()
    .required(),

  // Password validation (8+ chars, uppercase, lowercase, number)
  password: Joi.string()
    .min(8)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .required()
    .messages({
      "string.pattern.base":
        "Password must contain at least one uppercase letter, one lowercase letter, and one number",
      "string.min": "Password must be at least 8 characters long",
    }),

  // Weak password (for testing)
  weakPassword: Joi.string().min(6).required(),

  // Name validation
  name: Joi.string().trim().min(2).max(100).required(),

  // Phone number validation
  phone: Joi.string()
    .pattern(/^[+]?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4,6}$/)
    .optional()
    .allow(null, ""),

  // URL validation
  url: Joi.string().uri().optional().allow(null, ""),

  // Date validation
  date: Joi.date().iso().optional(),

  // Positive integer
  positiveInt: Joi.number().integer().positive().required(),

  // Non-negative integer
  nonNegativeInt: Joi.number().integer().min(0).required(),

  // UUID validation
  uuid: Joi.string()
    .guid({ version: ["uuidv4"] })
    .required(),
};

/**
 * Sanitize string input
 * Removes potentially harmful characters and scripts
 * @param {string} input - Input string to sanitize
 * @returns {string} - Sanitized string
 */
const sanitizeString = (input) => {
  if (typeof input !== "string") {
    return input;
  }

  // Remove HTML tags
  let sanitized = validator.stripLow(input);
  sanitized = validator.escape(sanitized);

  // Remove script tags and event handlers
  sanitized = sanitized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "");
  sanitized = sanitized.replace(/on\w+\s*=\s*["'][^"']*["']/gi, "");
  sanitized = sanitized.replace(/on\w+\s*=\s*[^\s>]*/gi, "");

  return sanitized.trim();
};

/**
 * Sanitize object recursively
 * @param {Object} obj - Object to sanitize
 * @returns {Object} - Sanitized object
 */
const sanitizeObject = (obj) => {
  if (obj === null || obj === undefined) {
    return obj;
  }

  if (typeof obj === "string") {
    return sanitizeString(obj);
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeObject(item));
  }

  if (typeof obj === "object") {
    const sanitized = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        sanitized[key] = sanitizeObject(obj[key]);
      }
    }
    return sanitized;
  }

  return obj;
};

/**
 * Validate email
 * @param {string} email - Email to validate
 * @returns {boolean} - True if valid
 */
const isValidEmail = (email) => {
  return validator.isEmail(email);
};

/**
 * Validate password strength
 * @param {string} password - Password to validate
 * @returns {Object} - Validation result with details
 */
const validatePasswordStrength = (password) => {
  const result = {
    isValid: true,
    errors: [],
  };

  if (!password || password.length < 8) {
    result.isValid = false;
    result.errors.push("Password must be at least 8 characters long");
  }

  if (!/[a-z]/.test(password)) {
    result.isValid = false;
    result.errors.push("Password must contain at least one lowercase letter");
  }

  if (!/[A-Z]/.test(password)) {
    result.isValid = false;
    result.errors.push("Password must contain at least one uppercase letter");
  }

  if (!/\d/.test(password)) {
    result.isValid = false;
    result.errors.push("Password must contain at least one number");
  }

  return result;
};

/**
 * Validate phone number
 * @param {string} phone - Phone number to validate
 * @returns {boolean} - True if valid
 */
const isValidPhone = (phone) => {
  if (!phone) return true; // Optional field
  return validator.isMobilePhone(phone, "any", { strictMode: false });
};

/**
 * Validate URL
 * @param {string} url - URL to validate
 * @returns {boolean} - True if valid
 */
const isValidUrl = (url) => {
  if (!url) return true; // Optional field
  return validator.isURL(url);
};

/**
 * Validate request data against schema
 * @param {Object} data - Data to validate
 * @param {Object} schema - Joi schema
 * @returns {Object} - { isValid, errors, value }
 */
const validateData = (data, schema) => {
  const { error, value } = schema.validate(data, {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    const errors = {};
    error.details.forEach((detail) => {
      const path = detail.path.join(".");
      errors[path] = detail.message;
    });

    return {
      isValid: false,
      errors,
      value: null,
    };
  }

  return {
    isValid: true,
    errors: {},
    value: sanitizeObject(value),
  };
};

/**
 * Create validation schema for user registration
 * @returns {Object} - Joi schema
 */
const createRegistrationSchema = () => {
  return Joi.object({
    email: schemas.email,
    password: schemas.password,
    name: schemas.name,
  });
};

/**
 * Create validation schema for login
 * @returns {Object} - Joi schema
 */
const createLoginSchema = () => {
  return Joi.object({
    email: schemas.email,
    password: Joi.string().required(),
  });
};

/**
 * Create validation schema for student
 * @returns {Object} - Joi schema
 */
const createStudentSchema = () => {
  return Joi.object({
    firstName: schemas.name,
    lastName: schemas.name,
    email: schemas.email,
    password: schemas.password,
    grandFatherName: Joi.string().trim().max(100).optional().allow(null, ""),
    phoneNumber: schemas.phone,
    address: Joi.string().trim().max(255).optional().allow(null, ""),
    contactName: Joi.string().trim().max(100).optional().allow(null, ""),
    age: Joi.number().integer().min(5).max(25).optional().allow(null),
    gender: Joi.string()
      .valid("Male", "Female", "Other")
      .optional()
      .allow(null, ""),
    year: Joi.number().integer().min(1).max(12).required(),
    gradeId: Joi.string().optional().allow(null, ""),
  });
};

/**
 * Create validation schema for teacher
 * @returns {Object} - Joi schema
 */
const createTeacherSchema = () => {
  return Joi.object({
    firstName: schemas.name,
    lastName: schemas.name,
    email: schemas.email,
    password: schemas.password,
    username: Joi.string().trim().min(3).max(50).required(),
    phoneNumber: schemas.phone,
    subject: Joi.string().trim().max(100).optional().allow(null, ""),
    workingExperience: Joi.number()
      .integer()
      .min(0)
      .max(60)
      .optional()
      .allow(null),
    photo: Joi.string().optional().allow(null, ""),
  });
};

/**
 * Create validation schema for parent
 * @returns {Object} - Joi schema
 */
const createParentSchema = () => {
  return Joi.object({
    firstName: schemas.name,
    lastName: schemas.name,
    email: schemas.email,
    password: schemas.password,
    phoneNumber: schemas.phone,
    occupation: Joi.string().trim().max(100).optional().allow(null, ""),
    address: Joi.string().trim().max(255).optional().allow(null, ""),
    relationship: Joi.string()
      .valid("Father", "Mother", "Guardian", "Other")
      .required(),
  });
};

module.exports = {
  schemas,
  sanitizeString,
  sanitizeObject,
  isValidEmail,
  validatePasswordStrength,
  isValidPhone,
  isValidUrl,
  validateData,
  createRegistrationSchema,
  createLoginSchema,
  createStudentSchema,
  createTeacherSchema,
  createParentSchema,
};
