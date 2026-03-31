const prisma = require('../config/database');
const { createHttpError } = require('../utils/httpError');
const activityService = require('./activityService');
const realtimeService = require('./realtimeService');

const taskInclude = {
  category: true,
  createdBy: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      role: true,
    },
  },
};

const priorityOrder = {
  LOW: 0,
  MEDIUM: 1,
  HIGH: 2,
  URGENT: 3,
};

const toDateOrNull = (value) => {
  if (value === undefined) {
    return undefined;
  }

  if (value === null || value === '') {
    return null;
  }

  return new Date(value);
};

class TaskService {
  async getTasks(userId, filters = {}) {
    const page = Math.max(Number(filters.page) || 1, 1);
    const limit = Math.min(Math.max(Number(filters.limit) || 24, 1), 100);
    const where = { userId };

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.priority) {
      where.priority = filters.priority;
    }

    if (filters.categoryId) {
      where.categoryId = filters.categoryId;
    }

    if (filters.search) {
      where.OR = [
        {
          title: {
            contains: filters.search,
            mode: 'insensitive',
          },
        },
        {
          description: {
            contains: filters.search,
            mode: 'insensitive',
          },
        },
      ];
    }

    if (filters.dueFrom || filters.dueTo) {
      where.dueDate = {};

      if (filters.dueFrom) {
        where.dueDate.gte = new Date(filters.dueFrom);
      }

      if (filters.dueTo) {
        where.dueDate.lte = new Date(filters.dueTo);
      }
    }

    const [items, total] = await Promise.all([
      prisma.task.findMany({
        where,
        include: taskInclude,
        orderBy: this.getOrderBy(filters.sortBy, filters.sortOrder),
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.task.count({ where }),
    ]);

    const orderedItems = filters.sortBy === 'priority'
      ? items.sort((left, right) => {
        const priorityDelta = priorityOrder[right.priority] - priorityOrder[left.priority];
        if (priorityDelta !== 0) {
          return priorityDelta;
        }

        return new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime();
      })
      : items;

    return {
      items: orderedItems,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  getOrderBy(sortBy, sortOrder) {
    if (!sortBy) {
      return [{ status: 'asc' }, { position: 'asc' }, { updatedAt: 'desc' }];
    }

    const order = sortOrder === 'asc' ? 'asc' : 'desc';

    if (sortBy === 'priority') {
      return [{ updatedAt: 'desc' }];
    }

    return [{ [sortBy]: order }, { updatedAt: 'desc' }];
  }

  async getTaskById(taskId, userId) {
    const task = await prisma.task.findFirst({
      where: { id: taskId, userId },
      include: taskInclude,
    });

    if (!task) {
      throw createHttpError(404, 'Task not found.');
    }

    return task;
  }

  async ensureCategoryOwnership(categoryId, userId) {
    if (!categoryId) {
      return null;
    }

    const category = await prisma.category.findFirst({
      where: { id: categoryId, userId },
      select: { id: true },
    });

    if (!category) {
      throw createHttpError(404, 'Category not found for this workspace.');
    }

    return category.id;
  }

  async getNextPosition(userId, status) {
    const aggregate = await prisma.task.aggregate({
      where: { userId, status },
      _max: { position: true },
    });

    return (aggregate._max.position ?? -1) + 1;
  }

  async createTask(userId, data) {
    const status = data.status || 'TODO';
    const categoryId = await this.ensureCategoryOwnership(data.categoryId, userId);
    const position = Number.isInteger(data.position)
      ? data.position
      : await this.getNextPosition(userId, status);

    const task = await prisma.task.create({
      data: {
        title: data.title,
        description: data.description || null,
        status,
        priority: data.priority || 'MEDIUM',
        dueDate: toDateOrNull(data.dueDate) || null,
        reminderAt: toDateOrNull(data.reminderAt) || null,
        categoryId,
        position,
        userId,
        createdById: userId,
      },
      include: taskInclude,
    });

    const activity = await activityService.log({
      userId,
      actorId: userId,
      taskId: task.id,
      categoryId: task.categoryId,
      entityType: 'TASK',
      action: 'CREATED',
      summary: `Created task "${task.title}".`,
      metadata: {
        status: task.status,
        priority: task.priority,
      },
    });

    realtimeService.publish(userId, {
      type: 'task.changed',
      payload: {
        action: 'created',
        task,
      },
    });
    realtimeService.publish(userId, {
      type: 'activity.logged',
      payload: activity,
    });

    return task;
  }

  async updateTask(taskId, userId, data) {
    const existingTask = await prisma.task.findFirst({
      where: { id: taskId, userId },
    });

    if (!existingTask) {
      throw createHttpError(404, 'Task not found.');
    }

    const nextStatus = data.status || existingTask.status;
    const nextCategoryId = data.categoryId === undefined
      ? undefined
      : await this.ensureCategoryOwnership(data.categoryId, userId);

    const nextPosition = data.position !== undefined
      ? data.position
      : data.status && data.status !== existingTask.status
        ? await this.getNextPosition(userId, nextStatus)
        : undefined;

    const task = await prisma.task.update({
      where: { id: taskId },
      data: {
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.description !== undefined ? { description: data.description || null } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.priority !== undefined ? { priority: data.priority } : {}),
        ...(data.dueDate !== undefined ? { dueDate: toDateOrNull(data.dueDate) } : {}),
        ...(data.reminderAt !== undefined ? { reminderAt: toDateOrNull(data.reminderAt), reminderSentAt: null } : {}),
        ...(data.categoryId !== undefined ? { categoryId: nextCategoryId } : {}),
        ...(nextPosition !== undefined ? { position: nextPosition } : {}),
      },
      include: taskInclude,
    });

    const touchedFields = Object.entries(data)
      .filter(([, value]) => value !== undefined)
      .map(([key]) => key);

    const activity = await activityService.log({
      userId,
      actorId: userId,
      taskId: task.id,
      categoryId: task.categoryId,
      entityType: 'TASK',
      action: 'UPDATED',
      summary: `Updated task "${task.title}".`,
      metadata: {
        touchedFields,
      },
    });

    realtimeService.publish(userId, {
      type: 'task.changed',
      payload: {
        action: 'updated',
        task,
      },
    });
    realtimeService.publish(userId, {
      type: 'activity.logged',
      payload: activity,
    });

    return task;
  }

  async deleteTask(taskId, userId) {
    const existingTask = await prisma.task.findFirst({
      where: { id: taskId, userId },
      select: {
        id: true,
        title: true,
        categoryId: true,
      },
    });

    if (!existingTask) {
      throw createHttpError(404, 'Task not found.');
    }

    await prisma.task.delete({
      where: { id: taskId },
    });

    const activity = await activityService.log({
      userId,
      actorId: userId,
      entityType: 'TASK',
      action: 'DELETED',
      summary: `Deleted task "${existingTask.title}".`,
      metadata: {
        deletedTaskId: existingTask.id,
      },
    });

    realtimeService.publish(userId, {
      type: 'task.changed',
      payload: {
        action: 'deleted',
        taskId: existingTask.id,
      },
    });
    realtimeService.publish(userId, {
      type: 'activity.logged',
      payload: activity,
    });
  }

  async reorderTasks(userId, updates) {
    const ids = updates.map((update) => update.id);
    const taskCount = await prisma.task.count({
      where: {
        userId,
        id: { in: ids },
      },
    });

    if (taskCount !== ids.length) {
      throw createHttpError(404, 'One or more tasks could not be found.');
    }

    await prisma.$transaction(
      updates.map((update) =>
        prisma.task.update({
          where: { id: update.id },
          data: {
            status: update.status,
            position: update.position,
          },
        })
      )
    );

    const activity = await activityService.log({
      userId,
      actorId: userId,
      entityType: 'TASK',
      action: 'REORDERED',
      summary: `Reordered ${updates.length} tasks on the board.`,
      metadata: {
        updates,
      },
    });

    realtimeService.publish(userId, {
      type: 'task.reordered',
      payload: {
        updates,
      },
    });
    realtimeService.publish(userId, {
      type: 'activity.logged',
      payload: activity,
    });
  }
}

module.exports = new TaskService();
