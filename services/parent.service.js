/**
 * Parent Management Service
 * Handles parent-related business logic
 */

const { logger } = require("../lib/logger");
const {
  ValidationError,
  NotFoundError,
  ConflictError,
} = require("../lib/errorHandler");
const { hashPassword } = require("../lib/crypto");
const { generateTemporaryPassword } = require("../lib/passwordGenerator");
const EmailService = require("../lib/emailService");

class ParentService {
  constructor(prismaRead, prismaWrite, config) {
    this.prismaRead = prismaRead;
    this.prismaWrite = prismaWrite;
    this.config = config;
    this.emailService = new EmailService(config);
  }

  /**
   * Create new parent with temporary password
   * @param {Object} data - Parent data
   * @returns {Object} - Created parent with temporary password
   */
  async createParent(data) {
    try {
      const { firstName, lastName, username, email, ...parentData } = data;

      // Check if parent email already exists
      const existingParent = await this.prismaRead.Parent.findUnique({
        where: { email },
      });

      if (existingParent) {
        throw new ConflictError("Parent with this email already exists");
      }

      // Generate temporary password
      const temporaryPassword = generateTemporaryPassword(12);
      const hashedPassword = await hashPassword(temporaryPassword);

      // Create parent with associated user
      const parent = await this.prismaWrite.Parent.create({
        data: {
          firstName,
          lastName,
          email,
          ...parentData,
          user: {
            create: {
              email,
              password: hashedPassword,
              role: "PARENT",
              requiresPasswordChange: true,
            },
          },
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          createdAt: true,
        },
      });

      logger.info(`Parent created: ${email}`);

      // Send temporary password email
      const emailResult = await this.emailService.sendTemporaryPasswordEmail(
        email,
        username || email.split('@')[0],
        temporaryPassword,
        "PARENT"
      );

      if (!emailResult.success) {
        logger.warn(`Failed to send temporary password email to ${email}:`, emailResult.error);
      }

      return {
        ...parent,
        temporaryPassword, // Return for display in admin panel
        emailSent: emailResult.success,
      };
    } catch (error) {
      if (error instanceof ConflictError) {
        throw error;
      }
      logger.error("Error creating parent:", error);
      throw new Error("Failed to create parent");
    }
  }

  /**
   * Get parent by ID
   * @param {string} parentId - Parent ID
   * @returns {Object} - Parent data
   */
  async getParentById(parentId) {
    try {
      const parent = await this.prismaRead.Parent.findUnique({
        where: { id: parentId },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (!parent) {
        throw new NotFoundError("Parent not found");
      }

      return parent;
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      logger.error(`Error fetching parent ${parentId}:`, error);
      throw new Error("Failed to fetch parent");
    }
  }

  /**
   * Get all parents with pagination
   * @param {Object} filters - Filter options (limit, offset)
   * @returns {Object} - Parents and total count
   */
  async getAllParents(filters = {}) {
    try {
      const { limit = 10, offset = 0 } = filters;

      const [parents, total] = await Promise.all([
        this.prismaRead.Parent.findMany({
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            createdAt: true,
          },
          take: limit,
          skip: offset,
        }),
        this.prismaRead.Parent.count(),
      ]);

      return {
        parents,
        total,
        limit,
        offset,
      };
    } catch (error) {
      logger.error("Error fetching parents:", error);
      throw new Error("Failed to fetch parents");
    }
  }

  /**
   * Update parent
   * @param {string} parentId - Parent ID
   * @param {Object} data - Update data
   * @returns {Object} - Updated parent
   */
  async updateParent(parentId, data) {
    try {
      const { email, ...updateData } = data;

      // Check if email is being changed and if it's already taken
      if (email) {
        const existingParent = await this.prismaRead.Parent.findUnique({
          where: { email },
        });

        if (existingParent && existingParent.id !== parentId) {
          throw new ConflictError("Email already in use");
        }

        updateData.email = email;
      }

      const updatedParent = await this.prismaWrite.Parent.update({
        where: { id: parentId },
        data: updateData,
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          updatedAt: true,
        },
      });

      logger.info(`Parent updated: ${parentId}`);

      return updatedParent;
    } catch (error) {
      if (error instanceof ConflictError) {
        throw error;
      }
      logger.error(`Error updating parent ${parentId}:`, error);
      throw new Error("Failed to update parent");
    }
  }

  /**
   * Delete parent
   * @param {string} parentId - Parent ID
   * @returns {Object} - Success response
   */
  async deleteParent(parentId) {
    try {
      // Get parent to find associated user
      const parent = await this.prismaRead.Parent.findUnique({
        where: { id: parentId },
        select: { userId: true },
      });

      if (!parent) {
        throw new NotFoundError("Parent not found");
      }

      // Delete associated user (which will cascade delete refresh tokens)
      if (parent.userId) {
        await this.prismaWrite.User.delete({
          where: { id: parent.userId },
        });
      }

      // Delete parent
      await this.prismaWrite.Parent.delete({
        where: { id: parentId },
      });

      logger.info(`Parent deleted: ${parentId}`);

      return { message: "Parent deleted successfully" };
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      logger.error(`Error deleting parent ${parentId}:`, error);
      throw new Error("Failed to delete parent");
    }
  }

  /**
   * Get parent by email
   * @param {string} email - Parent email
   * @returns {Object} - Parent data
   */
  async getParentByEmail(email) {
    try {
      const parent = await this.prismaRead.Parent.findUnique({
        where: { email },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          createdAt: true,
        },
      });

      if (!parent) {
        throw new NotFoundError("Parent not found");
      }

      return parent;
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      logger.error(`Error fetching parent by email ${email}:`, error);
      throw new Error("Failed to fetch parent");
    }
  }
}

module.exports = ParentService;
