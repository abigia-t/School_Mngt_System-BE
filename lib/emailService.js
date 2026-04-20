/**
 * Email Service
 * Handles sending emails using nodemailer
 */

const nodemailer = require('nodemailer');
const { logger } = require('./logger');

class EmailService {
  constructor(config) {
    this.config = config;
    this.transporter = null;
    this.initializeTransporter();
  }

  /**
   * Initialize email transporter
   */
  initializeTransporter() {
    try {
      // Use environment variables for email configuration
      const emailConfig = {
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.EMAIL_PORT || '587'),
        secure: process.env.EMAIL_SECURE === 'true', // true for 465, false for other ports
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASSWORD,
        },
      };

      // Validate email configuration
      if (!emailConfig.auth.user || !emailConfig.auth.pass) {
        logger.warn('Email service not configured. Emails will not be sent.');
        this.transporter = null;
        return;
      }

      this.transporter = nodemailer.createTransport(emailConfig);
      logger.info('Email service initialized successfully');
    } catch (error) {
      logger.error('Error initializing email service:', error);
      this.transporter = null;
    }
  }

  /**
   * Send email
   * @param {Object} options - Email options
   * @param {string} options.to - Recipient email
   * @param {string} options.subject - Email subject
   * @param {string} options.html - Email HTML content
   * @param {string} options.text - Email text content (optional)
   * @returns {Promise<Object>} - Send result
   */
  async sendEmail(options) {
    try {
      if (!this.transporter) {
        logger.warn('Email service not configured. Email not sent to:', options.to);
        return {
          success: false,
          message: 'Email service not configured',
        };
      }

      const mailOptions = {
        from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text || '',
      };

      const info = await this.transporter.sendMail(mailOptions);
      logger.info(`Email sent successfully to ${options.to}:`, info.messageId);

      return {
        success: true,
        messageId: info.messageId,
      };
    } catch (error) {
      logger.error(`Error sending email to ${options.to}:`, error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Send temporary password email
   * @param {string} email - User email
   * @param {string} username - User username
   * @param {string} temporaryPassword - Temporary password
   * @param {string} role - User role
   * @returns {Promise<Object>} - Send result
   */
  async sendTemporaryPasswordEmail(email, username, temporaryPassword, role) {
    try {
      const subject = `Your ${role} Account Credentials - Temhert Manager`;
      
      const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background-color: #187fe0a8; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="color: white; margin: 0;">Temhert Manager</h1>
          </div>
          
          <div style="background-color: #f5f5f5; padding: 30px; border-radius: 0 0 8px 8px;">
            <h2 style="color: #333;">Welcome to Temhert Manager!</h2>
            
            <p style="color: #666; font-size: 16px;">
              Your ${role.toLowerCase()} account has been created. Please use the credentials below to log in for the first time.
            </p>
            
            <div style="background-color: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #18e0e0;">
              <p style="margin: 10px 0; color: #333;">
                <strong>Username:</strong> <span style="font-family: monospace; background-color: #f0f0f0; padding: 5px 10px; border-radius: 4px;">${username}</span>
              </p>
              <p style="margin: 10px 0; color: #333;">
                <strong>Temporary Password:</strong> <span style="font-family: monospace; background-color: #f0f0f0; padding: 5px 10px; border-radius: 4px;">${temporaryPassword}</span>
              </p>
            </div>
            
            <div style="background-color: #fff3cd; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ffc107;">
              <p style="margin: 0; color: #856404;">
                <strong>⚠️ Important:</strong> You will be required to change this password on your first login. Please choose a strong password.
              </p>
            </div>
            
            <div style="margin: 30px 0;">
              <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/login" style="display: inline-block; background-color: #18e0e0; color: white; padding: 12px 30px; text-decoration: none; border-radius: 4px; font-weight: bold;">
                Go to Login
              </a>
            </div>
            
            <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
            
            <p style="color: #999; font-size: 12px; text-align: center;">
              If you did not request this account, please contact your administrator.
            </p>
          </div>
        </div>
      `;

      const text = `
Welcome to Temhert Manager!

Your ${role} account has been created. Please use the credentials below to log in for the first time.

Username: ${username}
Temporary Password: ${temporaryPassword}

IMPORTANT: You will be required to change this password on your first login. Please choose a strong password.

Login URL: ${process.env.FRONTEND_URL || 'http://localhost:3000'}/login

If you did not request this account, please contact your administrator.
      `;

      return await this.sendEmail({
        to: email,
        subject,
        html,
        text,
      });
    } catch (error) {
      logger.error('Error sending temporary password email:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Send password changed confirmation email
   * @param {string} email - User email
   * @param {string} username - User username
   * @returns {Promise<Object>} - Send result
   */
  async sendPasswordChangedEmail(email, username) {
    try {
      const subject = 'Password Changed Successfully - Temhert Manager';
      
      const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background-color: #187fe0a8; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="color: white; margin: 0;">Temhert Manager</h1>
          </div>
          
          <div style="background-color: #f5f5f5; padding: 30px; border-radius: 0 0 8px 8px;">
            <h2 style="color: #333;">Password Changed Successfully</h2>
            
            <p style="color: #666; font-size: 16px;">
              Your password has been changed successfully. You can now log in with your new password.
            </p>
            
            <div style="background-color: #d4edda; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #28a745;">
              <p style="margin: 0; color: #155724;">
                <strong>✓ Success:</strong> Your account is now fully activated.
              </p>
            </div>
            
            <div style="margin: 30px 0;">
              <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/login" style="display: inline-block; background-color: #18e0e0; color: white; padding: 12px 30px; text-decoration: none; border-radius: 4px; font-weight: bold;">
                Go to Login
              </a>
            </div>
            
            <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
            
            <p style="color: #999; font-size: 12px; text-align: center;">
              If you did not make this change, please contact your administrator immediately.
            </p>
          </div>
        </div>
      `;

      const text = `
Password Changed Successfully

Your password has been changed successfully. You can now log in with your new password.

Login URL: ${process.env.FRONTEND_URL || 'http://localhost:3000'}/login

If you did not make this change, please contact your administrator immediately.
      `;

      return await this.sendEmail({
        to: email,
        subject,
        html,
        text,
      });
    } catch (error) {
      logger.error('Error sending password changed email:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

module.exports = EmailService;
