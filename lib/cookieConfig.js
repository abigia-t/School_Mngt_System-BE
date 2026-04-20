/**
 * Secure cookie configuration utility
 * Provides consistent and secure cookie settings across the application
 */

/**
 * Get secure cookie options
 * @param {number} maxAge - Cookie expiration time in milliseconds
 * @returns {Object} - Cookie options
 */
const getSecureCookieOptions = (maxAge) => {
  return {
    httpOnly: true, // Prevent access from JavaScript (XSS protection)
    secure: process.env.NODE_ENV === "production", // Only send over HTTPS in production
    sameSite: "strict", // Prevent CSRF attacks
    maxAge, // Expiration time in milliseconds
    path: "/", // Cookie path
  };
};

/**
 * Access token cookie options
 * 15 minutes expiration
 */
const accessTokenCookieOptions = getSecureCookieOptions(15 * 60 * 1000);

/**
 * Refresh token cookie options
 * 7 days expiration
 */
const refreshTokenCookieOptions = getSecureCookieOptions(7 * 24 * 60 * 60 * 1000);

/**
 * Set authentication cookies
 * @param {Object} res - Express response object
 * @param {string} accessToken - Access token
 * @param {string} refreshToken - Refresh token
 */
const setAuthCookies = (res, accessToken, refreshToken) => {
  res.cookie("accessToken", accessToken, accessTokenCookieOptions);
  res.cookie("refreshToken", refreshToken, refreshTokenCookieOptions);
};

/**
 * Clear authentication cookies
 * @param {Object} res - Express response object
 */
const clearAuthCookies = (res) => {
  res.clearCookie("accessToken", { path: "/" });
  res.clearCookie("refreshToken", { path: "/" });
};

/**
 * Set single cookie with secure options
 * @param {Object} res - Express response object
 * @param {string} name - Cookie name
 * @param {string} value - Cookie value
 * @param {number} maxAge - Expiration time in milliseconds
 */
const setSecureCookie = (res, name, value, maxAge) => {
  res.cookie(name, value, getSecureCookieOptions(maxAge));
};

module.exports = {
  getSecureCookieOptions,
  accessTokenCookieOptions,
  refreshTokenCookieOptions,
  setAuthCookies,
  clearAuthCookies,
  setSecureCookie,
};
