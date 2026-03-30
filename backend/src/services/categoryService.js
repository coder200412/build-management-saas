const prisma = require('../config/database');
const { createHttpError } = require('../utils/httpError');

class CategoryService {
  async getCategories(userId) {
    return prisma.category.findMany({
      where: { userId },
      include: {
        _count: {
          select: {
            tasks: true,
          },
        },
      },
      orderBy: [{ name: 'asc' }],
    });
  }

  async getCategoryById(categoryId, userId) {
    const category = await prisma.category.findFirst({
      where: { id: categoryId, userId },
      include: {
        _count: {
          select: {
            tasks: true,
          },
        },
      },
    });

    if (!category) {
      throw createHttpError(404, 'Category not found.');
    }

    return category;
  }

  async createCategory(userId, data) {
    return prisma.category.create({
      data: {
        userId,
        name: data.name,
        description: data.description || null,
        color: data.color || '#1D4ED8',
      },
      include: {
        _count: {
          select: {
            tasks: true,
          },
        },
      },
    });
  }

  async updateCategory(categoryId, userId, data) {
    const existing = await prisma.category.findFirst({
      where: { id: categoryId, userId },
      select: { id: true },
    });

    if (!existing) {
      throw createHttpError(404, 'Category not found.');
    }

    return prisma.category.update({
      where: { id: categoryId },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.description !== undefined ? { description: data.description || null } : {}),
        ...(data.color !== undefined ? { color: data.color } : {}),
      },
      include: {
        _count: {
          select: {
            tasks: true,
          },
        },
      },
    });
  }

  async deleteCategory(categoryId, userId) {
    const existing = await prisma.category.findFirst({
      where: { id: categoryId, userId },
      select: { id: true },
    });

    if (!existing) {
      throw createHttpError(404, 'Category not found.');
    }

    await prisma.category.delete({
      where: { id: categoryId },
    });
  }
}

module.exports = new CategoryService();
