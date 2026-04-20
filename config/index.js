require("dotenv").config();
const { getConfig } = require("../lib/envConfig");

const config = getConfig();

module.exports = {
  schoolName: process.env.SCHOOL_NAME,
  JWT_Secret: config.jwt.secret,
  JWT_SALT: process.env.JWT_SALT,
  // Export full config for use throughout the application
  ...config,
};