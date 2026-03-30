const prisma = require('../config/database');
const env = require('../config/env');
const { comparePassword, hashPassword } = require('../utils/password');
const { createHttpError } = require('../utils/httpError');
const { generateAccessToken, generateRefreshToken, hashRefreshToken } = require('../utils/jwt');

const publicUserSelect = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
};

class AuthService {
  async register(data, metadata) {
    const existingUser = await prisma.user.findUnique({
      where: { email: data.email },
      select: { id: true },
    });

    if (existingUser) {
      throw createHttpError(409, 'An account with this email already exists.');
    }

    const passwordHash = await hashPassword(data.password);

    const user = await prisma.user.create({
      data: {
        email: data.email,
        firstName: data.firstName,
        lastName: data.lastName,
        passwordHash,
      },
      select: publicUserSelect,
    });

    return this.createSession(user, metadata);
  }

  async login(email, password, metadata) {
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw createHttpError(401, 'Invalid email or password.');
    }

    if (!user.isActive) {
      throw createHttpError(403, 'This account has been disabled.');
    }

    const isValidPassword = await comparePassword(password, user.passwordHash);

    if (!isValidPassword) {
      throw createHttpError(401, 'Invalid email or password.');
    }

    const { passwordHash, ...safeUser } = user;
    return this.createSession(safeUser, metadata);
  }

  async createSession(user, metadata) {
    const refreshToken = generateRefreshToken();
    const expiresAt = new Date(Date.now() + env.refreshTokenTtlDays * 24 * 60 * 60 * 1000);

    await prisma.refreshToken.create({
      data: {
        tokenHash: hashRefreshToken(refreshToken),
        userId: user.id,
        userAgent: metadata.userAgent,
        ipAddress: metadata.ipAddress,
        expiresAt,
      },
    });

    return {
      user,
      accessToken: generateAccessToken(user),
      refreshToken,
    };
  }

  async refreshSession(rawRefreshToken, metadata) {
    if (!rawRefreshToken) {
      throw createHttpError(401, 'Refresh token is required.');
    }

    const tokenRecord = await prisma.refreshToken.findUnique({
      where: { tokenHash: hashRefreshToken(rawRefreshToken) },
      include: {
        user: {
          select: publicUserSelect,
        },
      },
    });

    if (!tokenRecord || tokenRecord.revokedAt) {
      throw createHttpError(401, 'Refresh token is invalid.');
    }

    if (tokenRecord.expiresAt.getTime() < Date.now()) {
      await prisma.refreshToken.update({
        where: { id: tokenRecord.id },
        data: { revokedAt: new Date() },
      });
      throw createHttpError(401, 'Refresh token has expired.');
    }

    if (!tokenRecord.user.isActive) {
      throw createHttpError(403, 'This account has been disabled.');
    }

    await prisma.refreshToken.update({
      where: { id: tokenRecord.id },
      data: { revokedAt: new Date() },
    });

    return this.createSession(tokenRecord.user, metadata);
  }

  async logout(rawRefreshToken) {
    if (!rawRefreshToken) {
      return;
    }

    await prisma.refreshToken.updateMany({
      where: {
        tokenHash: hashRefreshToken(rawRefreshToken),
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  }

  async getCurrentUser(userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: publicUserSelect,
    });

    if (!user) {
      throw createHttpError(404, 'User not found.');
    }

    if (!user.isActive) {
      throw createHttpError(403, 'This account has been disabled.');
    }

    return user;
  }
}

module.exports = new AuthService();
