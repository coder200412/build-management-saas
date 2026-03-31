const prisma = require('../config/database');

const activityInclude = {
  actor: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      role: true,
    },
  },
  task: {
    select: {
      id: true,
      title: true,
      status: true,
      priority: true,
    },
  },
  category: {
    select: {
      id: true,
      name: true,
      color: true,
    },
  },
};

class ActivityService {
  async list(userId, filters = {}) {
    const limit = Math.min(Math.max(Number(filters.limit) || 12, 1), 50);

    return prisma.activityLog.findMany({
      where: { userId },
      include: activityInclude,
      orderBy: [{ createdAt: 'desc' }],
      take: limit,
    });
  }

  async log(data) {
    return prisma.activityLog.create({
      data: {
        userId: data.userId,
        actorId: data.actorId || null,
        taskId: data.taskId || null,
        categoryId: data.categoryId || null,
        entityType: data.entityType,
        action: data.action,
        summary: data.summary,
        metadata: data.metadata || undefined,
      },
      include: activityInclude,
    });
  }
}

module.exports = new ActivityService();
