/**
 * Authentication Service Unit Tests
 */

const AuthService = require('../../services/auth.service');
const { AuthenticationError, ConflictError } = require('../../lib/errorHandler');
const { hashPassword, comparePassword } = require('../../lib/crypto');

// Mock dependencies
jest.mock('../../lib/crypto');
jest.mock('../../lib/logger', () => ({
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  },
}));

describe('AuthService', () => {
  let authService;
  let mockPrismaRead;
  let mockPrismaWrite;
  let mockConfig;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();

    // Setup mock Prisma clients
    mockPrismaRead = {
      User: {
        findUnique: jest.fn(),
      },
      RefreshToken: {
        findUnique: jest.fn(),
      },
    };

    mockPrismaWrite = {
      User: {
        update: jest.fn(),
        create: jest.fn(),
      },
      RefreshToken: {
        create: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
      Admin: {
        create: jest.fn(),
      },
    };

    mockConfig = {
      JWT_Secret: 'test-secret-key',
      schoolName: 'Test School',
    };

    authService = new AuthService(mockPrismaRead, mockPrismaWrite, mockConfig);
  });

  describe('login', () => {
    it('should successfully login with valid credentials', async () => {
      const mockUser = {
        id: 'user-1',
        email: 'test@example.com',
        password: 'hashed-password',
        role: 'ADMIN',
        loginAttemptCount: 0,
        lastLoginAttempt: new Date(),
      };

      mockPrismaRead.User.findUnique.mockResolvedValue(mockUser);
      comparePassword.mockResolvedValue(true);
      mockPrismaWrite.User.update.mockResolvedValue(mockUser);
      mockPrismaWrite.RefreshToken.create.mockResolvedValue({
        token: 'refresh-token',
      });

      const result = await authService.login('test@example.com', 'password123');

      expect(result.user).toEqual({
        id: 'user-1',
        email: 'test@example.com',
        role: 'ADMIN',
      });
      expect(result.tokens).toBeDefined();
      expect(result.tokens.accessToken).toBeDefined();
      expect(result.tokens.refreshToken).toBeDefined();
    });

    it('should throw error for non-existent user', async () => {
      mockPrismaRead.User.findUnique.mockResolvedValue(null);

      await expect(authService.login('nonexistent@example.com', 'password')).rejects.toThrow(
        AuthenticationError
      );
    });

    it('should throw error for invalid password', async () => {
      const mockUser = {
        id: 'user-1',
        email: 'test@example.com',
        password: 'hashed-password',
        role: 'ADMIN',
        loginAttemptCount: 0,
        lastLoginAttempt: new Date(),
      };

      mockPrismaRead.User.findUnique.mockResolvedValue(mockUser);
      comparePassword.mockResolvedValue(false);
      mockPrismaWrite.User.update.mockResolvedValue({
        ...mockUser,
        loginAttemptCount: 1,
      });

      await expect(authService.login('test@example.com', 'wrongpassword')).rejects.toThrow(
        AuthenticationError
      );
    });

    it('should lock account after 5 failed attempts', async () => {
      const mockUser = {
        id: 'user-1',
        email: 'test@example.com',
        password: 'hashed-password',
        role: 'ADMIN',
        loginAttemptCount: 5,
        lastLoginAttempt: new Date(),
      };

      mockPrismaRead.User.findUnique.mockResolvedValue(mockUser);

      await expect(authService.login('test@example.com', 'password')).rejects.toThrow();
    });
  });

  describe('registerAdmin', () => {
    it('should successfully register new admin', async () => {
      mockPrismaRead.User.findUnique.mockResolvedValue(null);
      hashPassword.mockResolvedValue('hashed-password');
      mockPrismaWrite.Admin.create.mockResolvedValue({
        id: 'admin-1',
        name: 'Test Admin',
        user: {
          email: 'admin@example.com',
        },
      });

      const result = await authService.registerAdmin({
        name: 'Test Admin',
        email: 'admin@example.com',
        password: 'Password123',
      });

      expect(result.id).toBe('admin-1');
      expect(result.name).toBe('Test Admin');
      expect(result.email).toBe('admin@example.com');
    });

    it('should throw error if user already exists', async () => {
      mockPrismaRead.User.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'admin@example.com',
      });

      await expect(
        authService.registerAdmin({
          name: 'Test Admin',
          email: 'admin@example.com',
          password: 'Password123',
        })
      ).rejects.toThrow(ConflictError);
    });
  });

  describe('refreshAccessToken', () => {
    it('should successfully refresh access token', async () => {
      const mockRefreshToken = {
        token: 'refresh-token',
        userId: 'user-1',
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        revokedAt: null,
      };

      const mockUser = {
        id: 'user-1',
        email: 'test@example.com',
        role: 'ADMIN',
      };

      mockPrismaRead.RefreshToken.findUnique.mockResolvedValue(mockRefreshToken);
      mockPrismaRead.User.findUnique.mockResolvedValue(mockUser);

      const result = await authService.refreshAccessToken('refresh-token');

      expect(result.user).toEqual(mockUser);
      expect(result.accessToken).toBeDefined();
    });

    it('should throw error for revoked refresh token', async () => {
      const mockRefreshToken = {
        token: 'refresh-token',
        userId: 'user-1',
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        revokedAt: new Date(),
      };

      mockPrismaRead.RefreshToken.findUnique.mockResolvedValue(mockRefreshToken);

      await expect(authService.refreshAccessToken('refresh-token')).rejects.toThrow(
        AuthenticationError
      );
    });

    it('should throw error for expired refresh token', async () => {
      const mockRefreshToken = {
        token: 'refresh-token',
        userId: 'user-1',
        expiresAt: new Date(Date.now() - 1000),
        revokedAt: null,
      };

      mockPrismaRead.RefreshToken.findUnique.mockResolvedValue(mockRefreshToken);

      await expect(authService.refreshAccessToken('refresh-token')).rejects.toThrow(
        AuthenticationError
      );
    });
  });

  describe('logout', () => {
    it('should successfully logout user', async () => {
      mockPrismaWrite.RefreshToken.update.mockResolvedValue({
        token: 'refresh-token',
        revokedAt: new Date(),
      });

      const result = await authService.logout('refresh-token', 'user-1');

      expect(mockPrismaWrite.RefreshToken.update).toHaveBeenCalled();
    });
  });

  describe('revokeAllTokens', () => {
    it('should revoke all tokens for a user', async () => {
      mockPrismaWrite.RefreshToken.updateMany.mockResolvedValue({
        count: 3,
      });

      await authService.revokeAllTokens('user-1');

      expect(mockPrismaWrite.RefreshToken.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 'user-1' },
        }),
        expect.any(Object)
      );
    });
  });
});
