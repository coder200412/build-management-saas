const prisma = require('../config/database');
const { createHttpError } = require('../utils/httpError');
const activityService = require('./activityService');
const realtimeService = require('./realtimeService');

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

  async createCategory(userId, data, actorId = userId) {
    const category = await prisma.category.create({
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

    const activity = await activityService.log({
      userId,
      actorId,
      categoryId: category.id,
      entityType: 'CATEGORY',
      action: 'CREATED',
      summary: `Created category "${category.name}".`,
    });

    realtimeService.publish(userId, {
      type: 'category.changed',
      payload: {
        action: 'created',
        category,
      },
    });
    realtimeService.publish(userId, {
      type: 'activity.logged',
      payload: activity,
    });

    return category;
  }

  async updateCategory(categoryId, userId, data, actorId = userId) {
    const existing = await prisma.category.findFirst({
      where: { id: categoryId, userId },
      select: { id: true },
    });

    if (!existing) {
      throw createHttpError(404, 'Category not found.');
    }

    const category = await prisma.category.update({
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

    const activity = await activityService.log({
      userId,
      actorId,
      categoryId: category.id,
      entityType: 'CATEGORY',
      action: 'UPDATED',
      summary: `Updated category "${category.name}".`,
      metadata: {
        touchedFields: Object.keys(data).filter((key) => data[key] !== undefined),
      },
    });

    realtimeService.publish(userId, {
      type: 'category.changed',
      payload: {
        action: 'updated',
        category,
      },
    });
    realtimeService.publish(userId, {
      type: 'activity.logged',
      payload: activity,
    });

    return category;
  }

  async deleteCategory(categoryId, userId, actorId = userId) {
    const existing = await prisma.category.findFirst({
      where: { id: categoryId, userId },
      select: {
        id: true,
        name: true,
      },
    });

    if (!existing) {
      throw createHttpError(404, 'Category not found.');
    }

    await prisma.category.delete({
      where: { id: categoryId },
    });

    const activity = await activityService.log({
      userId,
      actorId,
      entityType: 'CATEGORY',
      action: 'DELETED',
      summary: `Deleted category "${existing.name}".`,
      metadata: {
        deletedCategoryId: existing.id,
      },
    });

    realtimeService.publish(userId, {
      type: 'category.changed',
      payload: {
        action: 'deleted',
        categoryId: existing.id,
      },
    });
    realtimeService.publish(userId, {
      type: 'activity.logged',
      payload: activity,
    });
  }
}

module.exports = new CategoryService();
