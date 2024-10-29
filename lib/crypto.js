const crypto = require("crypto");
const _CONFIG = require("../config/index");

// Function to hash password with a specific salt
const hashPassword = (password) => {
  const hash = crypto.pbkdf2Sync(
    password,
    _CONFIG.JWT_SALT,
    1000,
    64,
    "sha512"
  );
  return hash.toString("hex"); // Convert the hash to a hexadecimal string
};

module.exports = {
  hashPassword,
};
