/**
 * Jest Setup File
 * Configures test environment and global test utilities
 */

// Suppress console output during tests
global.console = {
  ...console,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET_KEY = 'test-secret-key-at-least-32-characters-long-for-testing';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/school_system_test';
process.env.LOG_LEVEL = 'ERROR';
