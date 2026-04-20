/**
 * Financial Management Service
 * Handles financial-related business logic
 */

const { logger } = require("../lib/logger");
const {
  ValidationError,
  NotFoundError,
  ConflictError,
} = require("../lib/errorHandler");

class FinancialService {
  constructor(prismaRead, prismaWrite) {
    this.prismaRead = prismaRead;
    this.prismaWrite = prismaWrite;
  }

  /**
   * Create payment record
   * @param {Object} data - Payment data
   * @returns {Object} - Created payment
   */
  async createPayment(data) {
    try {
      const { studentId, amount, description, paymentDate } = data;

      // Validate amount
      if (amount <= 0) {
        throw new ValidationError("Payment amount must be greater than 0");
      }

      // Check if student exists
      const student = await this.prismaRead.Student.findUnique({
        where: { id: studentId },
      });

      if (!student) {
        throw new NotFoundError("Student not found");
      }

      // Create payment record
      const payment = await this.prismaWrite.Payment.create({
        data: {
          studentId,
          amount,
          description,
          paymentDate: paymentDate || new Date(),
          status: "COMPLETED",
        },
        select: {
          id: true,
          studentId: true,
          amount: true,
          description: true,
          paymentDate: true,
          status: true,
          createdAt: true,
        },
      });

      logger.info(
        `Payment created: ${payment.id} for student ${studentId}, amount: ${amount}`
      );

      return payment;
    } catch (error) {
      if (
        error instanceof ValidationError ||
        error instanceof NotFoundError
      ) {
        throw error;
      }
      logger.error("Error creating payment:", error);
      throw new Error("Failed to create payment");
    }
  }

  /**
   * Get payment by ID
   * @param {string} paymentId - Payment ID
   * @returns {Object} - Payment data
   */
  async getPaymentById(paymentId) {
    try {
      const payment = await this.prismaRead.Payment.findUnique({
        where: { id: paymentId },
        select: {
          id: true,
          studentId: true,
          amount: true,
          description: true,
          paymentDate: true,
          status: true,
          createdAt: true,
        },
      });

      if (!payment) {
        throw new NotFoundError("Payment not found");
      }

      return payment;
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      logger.error(`Error fetching payment ${paymentId}:`, error);
      throw new Error("Failed to fetch payment");
    }
  }

  /**
   * Get all payments with pagination and filtering
   * @param {Object} filters - Filter options (studentId, limit, offset)
   * @returns {Object} - Payments and total count
   */
  async getAllPayments(filters = {}) {
    try {
      const { studentId, limit = 10, offset = 0 } = filters;

      const where = studentId ? { studentId } : {};

      const [payments, total] = await Promise.all([
        this.prismaRead.Payment.findMany({
          where,
          select: {
            id: true,
            studentId: true,
            amount: true,
            description: true,
            paymentDate: true,
            status: true,
            createdAt: true,
          },
          take: limit,
          skip: offset,
          orderBy: { paymentDate: "desc" },
        }),
        this.prismaRead.Payment.count({ where }),
      ]);

      return {
        payments,
        total,
        limit,
        offset,
      };
    } catch (error) {
      logger.error("Error fetching payments:", error);
      throw new Error("Failed to fetch payments");
    }
  }

  /**
   * Get payments by student ID
   * @param {string} studentId - Student ID
   * @param {Object} filters - Filter options (limit, offset)
   * @returns {Object} - Payments and total count
   */
  async getPaymentsByStudent(studentId, filters = {}) {
    try {
      const { limit = 10, offset = 0 } = filters;

      // Check if student exists
      const student = await this.prismaRead.Student.findUnique({
        where: { id: studentId },
      });

      if (!student) {
        throw new NotFoundError("Student not found");
      }

      const [payments, total] = await Promise.all([
        this.prismaRead.Payment.findMany({
          where: { studentId },
          select: {
            id: true,
            amount: true,
            description: true,
            paymentDate: true,
            status: true,
            createdAt: true,
          },
          take: limit,
          skip: offset,
          orderBy: { paymentDate: "desc" },
        }),
        this.prismaRead.Payment.count({ where: { studentId } }),
      ]);

      return {
        payments,
        total,
        limit,
        offset,
      };
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      logger.error(`Error fetching payments for student ${studentId}:`, error);
      throw new Error("Failed to fetch payments");
    }
  }

  /**
   * Update payment
   * @param {string} paymentId - Payment ID
   * @param {Object} data - Update data
   * @returns {Object} - Updated payment
   */
  async updatePayment(paymentId, data) {
    try {
      const { amount, ...updateData } = data;

      // Validate amount if provided
      if (amount !== undefined && amount <= 0) {
        throw new ValidationError("Payment amount must be greater than 0");
      }

      if (amount !== undefined) {
        updateData.amount = amount;
      }

      const updatedPayment = await this.prismaWrite.Payment.update({
        where: { id: paymentId },
        data: updateData,
        select: {
          id: true,
          studentId: true,
          amount: true,
          description: true,
          paymentDate: true,
          status: true,
          updatedAt: true,
        },
      });

      logger.info(`Payment updated: ${paymentId}`);

      return updatedPayment;
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      logger.error(`Error updating payment ${paymentId}:`, error);
      throw new Error("Failed to update payment");
    }
  }

  /**
   * Delete payment
   * @param {string} paymentId - Payment ID
   * @returns {Object} - Success response
   */
  async deletePayment(paymentId) {
    try {
      await this.prismaWrite.Payment.delete({
        where: { id: paymentId },
      });

      logger.info(`Payment deleted: ${paymentId}`);

      return { message: "Payment deleted successfully" };
    } catch (error) {
      logger.error(`Error deleting payment ${paymentId}:`, error);
      throw new Error("Failed to delete payment");
    }
  }

  /**
   * Get financial summary
   * @param {Object} filters - Filter options (studentId, startDate, endDate)
   * @returns {Object} - Financial summary
   */
  async getFinancialSummary(filters = {}) {
    try {
      const { studentId, startDate, endDate } = filters;

      const where = {};
      if (studentId) where.studentId = studentId;
      if (startDate || endDate) {
        where.paymentDate = {};
        if (startDate) where.paymentDate.gte = new Date(startDate);
        if (endDate) where.paymentDate.lte = new Date(endDate);
      }

      const payments = await this.prismaRead.Payment.findMany({
        where,
        select: {
          amount: true,
          status: true,
        },
      });

      const totalAmount = payments.reduce((sum, p) => sum + p.amount, 0);
      const completedAmount = payments
        .filter((p) => p.status === "COMPLETED")
        .reduce((sum, p) => sum + p.amount, 0);
      const pendingAmount = payments
        .filter((p) => p.status === "PENDING")
        .reduce((sum, p) => sum + p.amount, 0);

      logger.debug("Financial summary generated");

      return {
        totalAmount,
        completedAmount,
        pendingAmount,
        transactionCount: payments.length,
      };
    } catch (error) {
      logger.error("Error generating financial summary:", error);
      throw new Error("Failed to generate financial summary");
    }
  }
}

module.exports = FinancialService;
