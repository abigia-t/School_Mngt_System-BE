/**
 * Audit Logger
 * Logs security-relevant events for compliance and monitoring
 */

const { logger } = require("./logger");

/**
 * Audit event types
 */
const AuditEventType = {
  // Authentication events
  LOGIN_SUCCESS: "LOGIN_SUCCESS",
  LOGIN_FAILURE: "LOGIN_FAILURE",
  LOGOUT: "LOGOUT",
  TOKEN_REFRESH: "TOKEN_REFRESH",
  TOKEN_REVOKED: "TOKEN_REVOKED",

  // User management events
  USER_CREATED: "USER_CREATED",
  USER_UPDATED: "USER_UPDATED",
  USER_DELETED: "USER_DELETED",
  USER_ROLE_CHANGED: "USER_ROLE_CHANGED",
  PASSWORD_CHANGED: "PASSWORD_CHANGED",

  // Authorization events
  ACCESS_DENIED: "ACCESS_DENIED",
  PERMISSION_DENIED: "PERMISSION_DENIED",

  // Data access events
  DATA_ACCESSED: "DATA_ACCESSED",
  DATA_MODIFIED: "DATA_MODIFIED",
  DATA_DELETED: "DATA_DELETED",

  // Security events
  SECURITY_VIOLATION: "SECURITY_VIOLATION",
  RATE_LIMIT_EXCEEDED: "RATE_LIMIT_EXCEEDED",
  CSRF_TOKEN_INVALID: "CSRF_TOKEN_INVALID",
  SUSPICIOUS_ACTIVITY: "SUSPICIOUS_ACTIVITY",
};

/**
 * Audit Logger class
 */
class AuditLogger {
  /**
   * Log an audit event
   * @param {string} eventType - Type of event
   * @param {Object} data - Event data
   * @param {string} userId - User ID (optional)
   * @param {string} requestId - Request ID (optional)
   */
  static logEvent(eventType, data = {}, userId = null, requestId = null) {
    const auditEntry = {
      timestamp: new Date().toISOString(),
      eventType,
      userId,
      requestId,
      ...data,
    };

    // Log to audit logger
    logger.info(`AUDIT: ${eventType}`, auditEntry);

    // In production, this could be sent to:
    // - Elasticsearch for centralized logging
    // - Splunk for SIEM
    // - CloudWatch for AWS
    // - Datadog for monitoring
  }

  /**
   * Log successful login
   * @param {string} userId - User ID
   * @param {string} email - User email
   * @param {string} requestId - Request ID
   */
  static logLoginSuccess(userId, email, requestId) {
    this.logEvent(
      AuditEventType.LOGIN_SUCCESS,
      { email, ipAddress: this.getClientIP() },
      userId,
      requestId
    );
  }

  /**
   * Log failed login
   * @param {string} email - User email
   * @param {string} reason - Failure reason
   * @param {string} requestId - Request ID
   */
  static logLoginFailure(email, reason, requestId) {
    this.logEvent(
      AuditEventType.LOGIN_FAILURE,
      { email, reason, ipAddress: this.getClientIP() },
      null,
      requestId
    );
  }

  /**
   * Log logout
   * @param {string} userId - User ID
   * @param {string} requestId - Request ID
   */
  static logLogout(userId, requestId) {
    this.logEvent(
      AuditEventType.LOGOUT,
      { ipAddress: this.getClientIP() },
      userId,
      requestId
    );
  }

  /**
   * Log user creation
   * @param {string} createdUserId - Created user ID
   * @param {string} createdByUserId - User who created it
   * @param {string} email - New user email
   * @param {string} role - New user role
   * @param {string} requestId - Request ID
   */
  static logUserCreated(createdUserId, createdByUserId, email, role, requestId) {
    this.logEvent(
      AuditEventType.USER_CREATED,
      { createdUserId, email, role },
      createdByUserId,
      requestId
    );
  }

  /**
   * Log user update
   * @param {string} updatedUserId - Updated user ID
   * @param {string} updatedByUserId - User who updated it
   * @param {Object} changes - Changes made
   * @param {string} requestId - Request ID
   */
  static logUserUpdated(updatedUserId, updatedByUserId, changes, requestId) {
    this.logEvent(
      AuditEventType.USER_UPDATED,
      { updatedUserId, changes },
      updatedByUserId,
      requestId
    );
  }

  /**
   * Log user deletion
   * @param {string} deletedUserId - Deleted user ID
   * @param {string} deletedByUserId - User who deleted it
   * @param {string} email - Deleted user email
   * @param {string} requestId - Request ID
   */
  static logUserDeleted(deletedUserId, deletedByUserId, email, requestId) {
    this.logEvent(
      AuditEventType.USER_DELETED,
      { deletedUserId, email },
      deletedByUserId,
      requestId
    );
  }

  /**
   * Log role change
   * @param {string} userId - User ID
   * @param {string} oldRole - Old role
   * @param {string} newRole - New role
   * @param {string} changedByUserId - User who changed it
   * @param {string} requestId - Request ID
   */
  static logRoleChanged(userId, oldRole, newRole, changedByUserId, requestId) {
    this.logEvent(
      AuditEventType.USER_ROLE_CHANGED,
      { userId, oldRole, newRole },
      changedByUserId,
      requestId
    );
  }

  /**
   * Log password change
   * @param {string} userId - User ID
   * @param {string} requestId - Request ID
   */
  static logPasswordChanged(userId, requestId) {
    this.logEvent(
      AuditEventType.PASSWORD_CHANGED,
      { ipAddress: this.getClientIP() },
      userId,
      requestId
    );
  }

  /**
   * Log access denied
   * @param {string} userId - User ID
   * @param {string} resource - Resource accessed
   * @param {string} reason - Denial reason
   * @param {string} requestId - Request ID
   */
  static logAccessDenied(userId, resource, reason, requestId) {
    this.logEvent(
      AuditEventType.ACCESS_DENIED,
      { resource, reason, ipAddress: this.getClientIP() },
      userId,
      requestId
    );
  }

  /**
   * Log data access
   * @param {string} userId - User ID
   * @param {string} resource - Resource accessed
   * @param {string} action - Action performed
   * @param {string} requestId - Request ID
   */
  static logDataAccessed(userId, resource, action, requestId) {
    this.logEvent(
      AuditEventType.DATA_ACCESSED,
      { resource, action },
      userId,
      requestId
    );
  }

  /**
   * Log data modification
   * @param {string} userId - User ID
   * @param {string} resource - Resource modified
   * @param {Object} changes - Changes made
   * @param {string} requestId - Request ID
   */
  static logDataModified(userId, resource, changes, requestId) {
    this.logEvent(
      AuditEventType.DATA_MODIFIED,
      { resource, changes },
      userId,
      requestId
    );
  }

  /**
   * Log security violation
   * @param {string} violationType - Type of violation
   * @param {Object} details - Violation details
   * @param {string} userId - User ID (optional)
   * @param {string} requestId - Request ID
   */
  static logSecurityViolation(violationType, details, userId, requestId) {
    this.logEvent(
      AuditEventType.SECURITY_VIOLATION,
      { violationType, ...details, ipAddress: this.getClientIP() },
      userId,
      requestId
    );
  }

  /**
   * Log rate limit exceeded
   * @param {string} identifier - IP or user ID
   * @param {string} endpoint - Endpoint accessed
   * @param {string} requestId - Request ID
   */
  static logRateLimitExceeded(identifier, endpoint, requestId) {
    this.logEvent(
      AuditEventType.RATE_LIMIT_EXCEEDED,
      { identifier, endpoint, ipAddress: this.getClientIP() },
      null,
      requestId
    );
  }

  /**
   * Get client IP address (placeholder)
   * @returns {string} - Client IP
   */
  static getClientIP() {
    // This would be populated from request context in actual implementation
    return "0.0.0.0";
  }
}

module.exports = {
  AuditLogger,
  AuditEventType,
};
