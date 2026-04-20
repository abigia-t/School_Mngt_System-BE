/**
 * Graceful Shutdown Handler
 * Handles graceful shutdown of the application
 */

const Logger = require("../lib/logger");
const logger = new Logger("GracefulShutdown");

let isShuttingDown = false;

/**
 * Graceful shutdown middleware
 * Prevents new requests during shutdown
 */
const gracefulShutdownMiddleware = (req, res, next) => {
  if (isShuttingDown) {
    res.status(503).json({
      success: false,
      error: {
        code: "SERVICE_UNAVAILABLE",
        message: "Server is shutting down",
      },
    });
    return;
  }
  next();
};

/**
 * Setup graceful shutdown handlers
 * @param {Object} server - Express server instance
 * @param {Object} prismaRead - Prisma read client
 * @param {Object} prismaWrite - Prisma write client
 */
const setupGracefulShutdown = (server, prismaRead, prismaWrite) => {
  const shutdown = async (signal) => {
    if (isShuttingDown) return;

    isShuttingDown = true;
    logger.info(`${signal} received, starting graceful shutdown...`);

    try {
      // Stop accepting new connections
      server.close(async () => {
        logger.info("HTTP server closed");

        // Close database connections
        try {
          await prismaRead.$disconnect();
          logger.info("Prisma read client disconnected");
        } catch (error) {
          logger.error("Error disconnecting Prisma read client:", error);
        }

        try {
          await prismaWrite.$disconnect();
          logger.info("Prisma write client disconnected");
        } catch (error) {
          logger.error("Error disconnecting Prisma write client:", error);
        }

        logger.info("Graceful shutdown completed");
        process.exit(0);
      });

      // Force shutdown after 30 seconds
      setTimeout(() => {
        logger.error("Graceful shutdown timeout, forcing exit");
        process.exit(1);
      }, 30000);
    } catch (error) {
      logger.error("Error during graceful shutdown:", error);
      process.exit(1);
    }
  };

  // Handle termination signals
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));

  // Handle uncaught exceptions
  process.on("uncaughtException", (error) => {
    logger.error("Uncaught exception:", error);
    shutdown("uncaughtException");
  });

  // Handle unhandled promise rejections
  process.on("unhandledRejection", (reason, promise) => {
    logger.error("Unhandled rejection at:", promise, "reason:", reason);
    shutdown("unhandledRejection");
  });
};

module.exports = {
  gracefulShutdownMiddleware,
  setupGracefulShutdown,
};
