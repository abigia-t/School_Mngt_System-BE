/**
 * User Management Service
 * Handles user-related business logic
 */

const { logger } = require("../lib/logger");
const {
  ValidationError,
  NotFoundError,
  ConflictError,
} = require("../lib/errorHandler");
const { hashPassword } = require("../lib/crypto");

class UserService {
  constructor(prismaRead, prismaWrite) {
    this.prismaRead = prismaRead;
    this.prismaWrite = prismaWrite;
  }

  /**
   * Get user by ID
   * @param {string} userId - User ID
   * @returns {Object} - User data
   */
  async getUserById(userId) {
    try {
      const user = await this.prismaRead.User.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          role: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (!user) {
        throw new NotFoundError("User not found");
      }

      return user;
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      logger.error(`Error fetching user ${userId}:`, error);
      throw new Error("Failed to fetch user");
    }
  }

  /**
   * Get user by email
   * @param {string} email - User email
   * @returns {Object} - User data
   */
  async getUserByEmail(email) {
    try {
      const user = await this.prismaRead.User.findUnique({
        where: { email },
        select: {
          id: true,
          email: true,
          role: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (!user) {
        throw new NotFoundError("User not found");
      }

      return user;
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      logger.error(`Error fetching user by email ${email}:`, error);
      throw new Error("Failed to fetch user");
    }
  }

  /**
   * Update user profile
   * @param {string} userId - User ID
   * @param {Object} data - Update data
   * @returns {Object} - Updated user data
   */
  async updateUserProfile(userId, data) {
    try {
      const { email, ...updateData } = data;

      // Check if email is being changed and if it's already taken
      if (email) {
        const existingUser = await this.prismaRead.User.findUnique({
          where: { email },
        });

        if (existingUser && existingUser.id !== userId) {
          throw new ConflictError("Email already in use");
        }

        updateData.email = email;
      }

      const updatedUser = await this.prismaWrite.User.update({
        where: { id: userId },
        data: updateData,
        select: {
          id: true,
          email: true,
          role: true,
          updatedAt: true,
        },
      });

      logger.info(`User profile updated: ${userId}`);

      return updatedUser;
    } catch (error) {
      if (error instanceof ConflictError) {
        throw error;
      }
      logger.error(`Error updating user profile ${userId}:`, error);
      throw new Error("Failed to update user profile");
    }
  }

  /**
   * Change user password
   * @param {string} userId - User ID
   * @param {string} newPassword - New password
   * @returns {Object} - Success response
   */
  async changePassword(userId, newPassword) {
    try {
      const hashedPassword = await hashPassword(newPassword);

      const updatedUser = await this.prismaWrite.User.update({
        where: { id: userId },
        data: {
          password: hashedPassword,
          requiresPasswordChange: false,
          passwordChangedAt: new Date(),
        },
      });

      logger.info(`Password changed for user: ${userId}`);

      return {
        message: "Password changed successfully",
        user: {
          id: updatedUser.id,
          email: updatedUser.email,
          role: updatedUser.role,
        },
      };
    } catch (error) {
      logger.error(`Error changing password for user ${userId}:`, error);
      throw new Error("Failed to change password");
    }
  }

  /**
   * Get all users with optional filtering
   * @param {Object} filters - Filter options (role, limit, offset)
   * @returns {Object} - Users and total count
   */
  async getAllUsers(filters = {}) {
    try {
      const { role, limit = 10, offset = 0 } = filters;

      const where = role ? { role } : {};

      const [users, total] = await Promise.all([
        this.prismaRead.User.findMany({
          where,
          select: {
            id: true,
            email: true,
            role: true,
            createdAt: true,
          },
          take: limit,
          skip: offset,
        }),
        this.prismaRead.User.count({ where }),
      ]);

      return {
        users,
        total,
        limit,
        offset,
      };
    } catch (error) {
      logger.error("Error fetching users:", error);
      throw new Error("Failed to fetch users");
    }
  }

  /**
   * Delete user
   * @param {string} userId - User ID
   * @returns {Object} - Success response
   */
  async deleteUser(userId) {
    try {
      // Revoke all refresh tokens
      await this.prismaWrite.RefreshToken.deleteMany({
        where: { userId },
      });

      // Delete user
      await this.prismaWrite.User.delete({
        where: { id: userId },
      });

      logger.info(`User deleted: ${userId}`);

      return { message: "User deleted successfully" };
    } catch (error) {
      logger.error(`Error deleting user ${userId}:`, error);
      throw new Error("Failed to delete user");
    }
  }

  /**
   * Update user role
   * @param {string} userId - User ID
   * @param {string} newRole - New role
   * @returns {Object} - Updated user data
   */
  async updateUserRole(userId, newRole) {
    try {
      const validRoles = ["ADMIN", "TEACHER", "PARENT", "STUDENT"];

      if (!validRoles.includes(newRole)) {
        throw new ValidationError(`Invalid role: ${newRole}`);
      }

      const updatedUser = await this.prismaWrite.User.update({
        where: { id: userId },
        data: { role: newRole },
        select: {
          id: true,
          email: true,
          role: true,
        },
      });

      // Revoke all existing tokens to force re-authentication
      await this.prismaWrite.RefreshToken.updateMany({
        where: { userId },
        data: { revokedAt: new Date() },
      });

      logger.info(`User role updated: ${userId} -> ${newRole}`);

      return updatedUser;
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      logger.error(`Error updating user role for ${userId}:`, error);
      throw new Error("Failed to update user role");
    }
  }
}

module.exports = UserService;
