/**
 * Teacher Management Service
 * Handles teacher-related business logic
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

class TeacherService {
  constructor(prismaRead, prismaWrite, config) {
    this.prismaRead = prismaRead;
    this.prismaWrite = prismaWrite;
    this.config = config;
    this.emailService = new EmailService(config);
  }

  /**
   * Create new teacher with temporary password
   * @param {Object} data - Teacher data
   * @returns {Object} - Created teacher with temporary password
   */
  async createTeacher(data) {
    try {
      const { firstName, lastName, username, email, ...teacherData } = data;

      // Check if teacher email already exists
      const existingTeacher = await this.prismaRead.Teacher.findUnique({
        where: { email },
      });

      if (existingTeacher) {
        throw new ConflictError("Teacher with this email already exists");
      }

      // Generate temporary password
      const temporaryPassword = generateTemporaryPassword(12);
      const hashedPassword = await hashPassword(temporaryPassword);

      // Create teacher with associated user
      const teacher = await this.prismaWrite.Teacher.create({
        data: {
          firstName,
          lastName,
          username: username || email.split('@')[0],
          email,
          ...teacherData,
          user: {
            create: {
              email,
              password: hashedPassword,
              role: "TEACHER",
              requiresPasswordChange: true,
            },
          },
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          username: true,
          createdAt: true,
        },
      });

      logger.info(`Teacher created: ${email}`);

      // Send temporary password email
      const emailResult = await this.emailService.sendTemporaryPasswordEmail(
        email,
        username || email.split('@')[0],
        temporaryPassword,
        "TEACHER"
      );

      if (!emailResult.success) {
        logger.warn(`Failed to send temporary password email to ${email}:`, emailResult.error);
      }

      return {
        ...teacher,
        temporaryPassword, // Return for display in admin panel
        emailSent: emailResult.success,
      };
    } catch (error) {
      if (error instanceof ConflictError) {
        throw error;
      }
      logger.error("Error creating teacher:", error);
      throw new Error("Failed to create teacher");
    }
  }

  /**
   * Get teacher by ID
   * @param {string} teacherId - Teacher ID
   * @returns {Object} - Teacher data
   */
  async getTeacherById(teacherId) {
    try {
      const teacher = await this.prismaRead.Teacher.findUnique({
        where: { id: teacherId },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          username: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (!teacher) {
        throw new NotFoundError("Teacher not found");
      }

      return teacher;
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      logger.error(`Error fetching teacher ${teacherId}:`, error);
      throw new Error("Failed to fetch teacher");
    }
  }

  /**
   * Get all teachers with pagination
   * @param {Object} filters - Filter options (limit, offset)
   * @returns {Object} - Teachers and total count
   */
  async getAllTeachers(filters = {}) {
    try {
      const { limit = 10, offset = 0 } = filters;

      const [teachers, total] = await Promise.all([
        this.prismaRead.Teacher.findMany({
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            username: true,
            createdAt: true,
          },
          take: limit,
          skip: offset,
        }),
        this.prismaRead.Teacher.count(),
      ]);

      return {
        teachers,
        total,
        limit,
        offset,
      };
    } catch (error) {
      logger.error("Error fetching teachers:", error);
      throw new Error("Failed to fetch teachers");
    }
  }

  /**
   * Update teacher
   * @param {string} teacherId - Teacher ID
   * @param {Object} data - Update data
   * @returns {Object} - Updated teacher
   */
  async updateTeacher(teacherId, data) {
    try {
      const { email, ...updateData } = data;

      // Check if email is being changed and if it's already taken
      if (email) {
        const existingTeacher = await this.prismaRead.Teacher.findUnique({
          where: { email },
        });

        if (existingTeacher && existingTeacher.id !== teacherId) {
          throw new ConflictError("Email already in use");
        }

        updateData.email = email;
      }

      const updatedTeacher = await this.prismaWrite.Teacher.update({
        where: { id: teacherId },
        data: updateData,
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          username: true,
          updatedAt: true,
        },
      });

      logger.info(`Teacher updated: ${teacherId}`);

      return updatedTeacher;
    } catch (error) {
      if (error instanceof ConflictError) {
        throw error;
      }
      logger.error(`Error updating teacher ${teacherId}:`, error);
      throw new Error("Failed to update teacher");
    }
  }

  /**
   * Delete teacher
   * @param {string} teacherId - Teacher ID
   * @returns {Object} - Success response
   */
  async deleteTeacher(teacherId) {
    try {
      // Get teacher to find associated user
      const teacher = await this.prismaRead.Teacher.findUnique({
        where: { id: teacherId },
        select: { userId: true },
      });

      if (!teacher) {
        throw new NotFoundError("Teacher not found");
      }

      // Delete associated user (which will cascade delete refresh tokens)
      if (teacher.userId) {
        await this.prismaWrite.User.delete({
          where: { id: teacher.userId },
        });
      }

      // Delete teacher
      await this.prismaWrite.Teacher.delete({
        where: { id: teacherId },
      });

      logger.info(`Teacher deleted: ${teacherId}`);

      return { message: "Teacher deleted successfully" };
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      logger.error(`Error deleting teacher ${teacherId}:`, error);
      throw new Error("Failed to delete teacher");
    }
  }

  /**
   * Get teacher by email
   * @param {string} email - Teacher email
   * @returns {Object} - Teacher data
   */
  async getTeacherByEmail(email) {
    try {
      const teacher = await this.prismaRead.Teacher.findUnique({
        where: { email },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          username: true,
          createdAt: true,
        },
      });

      if (!teacher) {
        throw new NotFoundError("Teacher not found");
      }

      return teacher;
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      logger.error(`Error fetching teacher by email ${email}:`, error);
      throw new Error("Failed to fetch teacher");
    }
  }
}

module.exports = TeacherService;
