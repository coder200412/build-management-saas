const prisma = require('../config/database');
const { hashPassword } = require('../utils/password');
const { createHttpError } = require('../utils/httpError');

const userSummarySelect = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  role: true,
  isActive: true,
  isEmailVerified: true,
  emailVerifiedAt: true,
  createdAt: true,
  updatedAt: true,
  _count: {
    select: {
      tasks: true,
      categories: true,
    },
  },
};

class UserService {
  async getAllUsers(filters = {}) {
    const page = Math.max(Number(filters.page) || 1, 1);
    const limit = Math.min(Math.max(Number(filters.limit) || 12, 1), 100);
    const where = {};

    if (filters.search) {
      where.OR = [
        { email: { contains: filters.search, mode: 'insensitive' } },
        { firstName: { contains: filters.search, mode: 'insensitive' } },
        { lastName: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: userSummarySelect,
        orderBy: [{ createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.user.count({ where }),
    ]);

    return {
      items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getUserById(userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: userSummarySelect,
    });

    if (!user) {
      throw createHttpError(404, 'User not found.');
    }

    return user;
  }

  async updateUser(userId, data, currentUser) {
    if (currentUser.id === userId && data.role && data.role !== currentUser.role) {
      throw createHttpError(400, 'Admins cannot change their own role.');
    }

    const existing = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!existing) {
      throw createHttpError(404, 'User not found.');
    }

    return prisma.user.update({
      where: { id: userId },
      data: {
        ...(data.firstName !== undefined ? { firstName: data.firstName } : {}),
        ...(data.lastName !== undefined ? { lastName: data.lastName } : {}),
        ...(data.email !== undefined ? { email: data.email } : {}),
        ...(data.role !== undefined ? { role: data.role } : {}),
        ...(data.password !== undefined ? { passwordHash: await hashPassword(data.password) } : {}),
      },
      select: userSummarySelect,
    });
  }

  async toggleUserStatus(userId, currentUser) {
    if (currentUser.id === userId) {
      throw createHttpError(400, 'Admins cannot disable their own account.');
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, isActive: true },
    });

    if (!user) {
      throw createHttpError(404, 'User not found.');
    }

    return prisma.user.update({
      where: { id: userId },
      data: {
        isActive: !user.isActive,
      },
      select: userSummarySelect,
    });
  }

  async deleteUser(userId, currentUser) {
    if (currentUser.id === userId) {
      throw createHttpError(400, 'Admins cannot delete their own account.');
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!user) {
      throw createHttpError(404, 'User not found.');
    }

    await prisma.user.delete({
      where: { id: userId },
    });
  }
}

module.exports = new UserService();
