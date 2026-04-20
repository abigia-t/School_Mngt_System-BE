/**
 * Student Management Service
 * Handles student-related business logic
 */

const { logger } = require("../lib/logger");
const {
  ValidationError,
  NotFoundError,
  ConflictError,
} = require("../lib/errorHandler");
const { hashPassword } = require("../lib/crypto");

class StudentService {
  constructor(prismaRead, prismaWrite) {
    this.prismaRead = prismaRead;
    this.prismaWrite = prismaWrite;
  }

  /**
   * Create new student
   * @param {Object} data - Student data
   * @returns {Object} - Created student
   */
  async createStudent(data) {
    try {
      const { email, password, name, ...studentData } = data;

      // Check if student email already exists
      const existingStudent = await this.prismaRead.Student.findUnique({
        where: { email },
      });

      if (existingStudent) {
        throw new ConflictError("Student with this email already exists");
      }

      // Hash password
      const hashedPassword = await hashPassword(password);

      // Create student with associated user
      const student = await this.prismaWrite.Student.create({
        data: {
          ...studentData,
          email,
          user: {
            create: {
              email,
              password: hashedPassword,
              role: "STUDENT",
            },
          },
        },
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
        },
      });

      logger.info(`Student created: ${email}`);

      return student;
    } catch (error) {
      if (error instanceof ConflictError) {
        throw error;
      }
      logger.error("Error creating student:", error);
      throw new Error("Failed to create student");
    }
  }

  /**
   * Get student by ID
   * @param {string} studentId - Student ID
   * @returns {Object} - Student data
   */
  async getStudentById(studentId) {
    try {
      const student = await this.prismaRead.Student.findUnique({
        where: { id: studentId },
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (!student) {
        throw new NotFoundError("Student not found");
      }

      return student;
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      logger.error(`Error fetching student ${studentId}:`, error);
      throw new Error("Failed to fetch student");
    }
  }

  /**
   * Get all students with pagination
   * @param {Object} filters - Filter options (limit, offset)
   * @returns {Object} - Students and total count
   */
  async getAllStudents(filters = {}) {
    try {
      const { limit = 10, offset = 0 } = filters;

      const [students, total] = await Promise.all([
        this.prismaRead.Student.findMany({
          select: {
            id: true,
            email: true,
            name: true,
            createdAt: true,
          },
          take: limit,
          skip: offset,
        }),
        this.prismaRead.Student.count(),
      ]);

      return {
        students,
        total,
        limit,
        offset,
      };
    } catch (error) {
      logger.error("Error fetching students:", error);
      throw new Error("Failed to fetch students");
    }
  }

  /**
   * Update student
   * @param {string} studentId - Student ID
   * @param {Object} data - Update data
   * @returns {Object} - Updated student
   */
  async updateStudent(studentId, data) {
    try {
      const { email, ...updateData } = data;

      // Check if email is being changed and if it's already taken
      if (email) {
        const existingStudent = await this.prismaRead.Student.findUnique({
          where: { email },
        });

        if (existingStudent && existingStudent.id !== studentId) {
          throw new ConflictError("Email already in use");
        }

        updateData.email = email;
      }

      const updatedStudent = await this.prismaWrite.Student.update({
        where: { id: studentId },
        data: updateData,
        select: {
          id: true,
          email: true,
          name: true,
          updatedAt: true,
        },
      });

      logger.info(`Student updated: ${studentId}`);

      return updatedStudent;
    } catch (error) {
      if (error instanceof ConflictError) {
        throw error;
      }
      logger.error(`Error updating student ${studentId}:`, error);
      throw new Error("Failed to update student");
    }
  }

  /**
   * Delete student
   * @param {string} studentId - Student ID
   * @returns {Object} - Success response
   */
  async deleteStudent(studentId) {
    try {
      // Get student to find associated user
      const student = await this.prismaRead.Student.findUnique({
        where: { id: studentId },
        select: { userId: true },
      });

      if (!student) {
        throw new NotFoundError("Student not found");
      }

      // Delete associated user (which will cascade delete refresh tokens)
      if (student.userId) {
        await this.prismaWrite.User.delete({
          where: { id: student.userId },
        });
      }

      // Delete student
      await this.prismaWrite.Student.delete({
        where: { id: studentId },
      });

      logger.info(`Student deleted: ${studentId}`);

      return { message: "Student deleted successfully" };
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      logger.error(`Error deleting student ${studentId}:`, error);
      throw new Error("Failed to delete student");
    }
  }

  /**
   * Get student by email
   * @param {string} email - Student email
   * @returns {Object} - Student data
   */
  async getStudentByEmail(email) {
    try {
      const student = await this.prismaRead.Student.findUnique({
        where: { email },
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
        },
      });

      if (!student) {
        throw new NotFoundError("Student not found");
      }

      return student;
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      logger.error(`Error fetching student by email ${email}:`, error);
      throw new Error("Failed to fetch student");
    }
  }
}

module.exports = StudentService;
