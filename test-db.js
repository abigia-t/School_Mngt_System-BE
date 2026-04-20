const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  try {
    // Test connection
    const result = await prisma.$queryRaw`SELECT DATABASE() as db`;
    console.log("Connected to database:", result);

    // Get all tables
    const tables = await prisma.$queryRaw`SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE()`;
    console.log("\nTables in database:");
    tables.forEach((t) => console.log(`  - ${t.TABLE_NAME}`));

    // Count records in each table
    console.log("\nRecord counts:");
    for (const table of tables) {
      const count = await prisma.$queryRawUnsafe(
        `SELECT COUNT(*) as count FROM ${table.TABLE_NAME}`
      );
      console.log(`  ${table.TABLE_NAME}: ${count[0].count} records`);
    }
  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
