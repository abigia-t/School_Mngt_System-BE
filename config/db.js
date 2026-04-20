const { PrismaClient } = require("@prisma/client");

// Connection pooling configuration
const prismaClientConfig = {
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
  // Enable query logging in development
  log:
    process.env.NODE_ENV === "development"
      ? ["query", "error", "warn"]
      : ["error"],
};

// Create Prisma clients with connection pooling
// Prisma automatically handles connection pooling through the database URL
// For production, ensure DATABASE_URL includes connection pool parameters:
// postgresql://user:password@host:port/db?schema=public&connection_limit=10&pool_timeout=0
exports.prismaRead = new PrismaClient(prismaClientConfig);

exports.prismaWrite = new PrismaClient(prismaClientConfig);

// Handle graceful shutdown
process.on("SIGTERM", async () => {
  console.log("SIGTERM received, closing database connections...");
  await exports.prismaRead.$disconnect();
  await exports.prismaWrite.$disconnect();
  process.exit(0);
});

process.on("SIGINT", async () => {
  console.log("SIGINT received, closing database connections...");
  await exports.prismaRead.$disconnect();
  await exports.prismaWrite.$disconnect();
  process.exit(0);
});