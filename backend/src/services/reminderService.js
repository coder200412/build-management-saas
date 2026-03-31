const prisma = require('../config/database');
const env = require('../config/env');
const logger = require('../config/logger');
const activityService = require('./activityService');
const emailService = require('./emailService');
const realtimeService = require('./realtimeService');

const reminderTaskInclude = {
  user: {
    select: {
      id: true,
      email: true,
      firstName: true,
      isActive: true,
      isEmailVerified: true,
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

class ReminderService {
  constructor() {
    this.intervalId = null;
    this.running = false;
  }

  start() {
    if (!env.remindersEnabled || this.intervalId) {
      return;
    }

    this.intervalId = setInterval(() => {
      void this.processDueReminders();
    }, env.reminderPollIntervalMs);

    void this.processDueReminders();
    logger.info('Reminder service started.', {
      pollIntervalMs: env.reminderPollIntervalMs,
    });
  }

  stop() {
    if (!this.intervalId) {
      return;
    }

    clearInterval(this.intervalId);
    this.intervalId = null;
  }

  async processDueReminders() {
    if (this.running) {
      return;
    }

    this.running = true;

    try {
      const dueTasks = await prisma.task.findMany({
        where: {
          reminderAt: {
            lte: new Date(),
          },
          reminderSentAt: null,
          status: {
            not: 'DONE',
          },
          user: {
            isActive: true,
            isEmailVerified: true,
          },
        },
        include: reminderTaskInclude,
        orderBy: [{ reminderAt: 'asc' }],
        take: 20,
      });

      for (const task of dueTasks) {
        await emailService.sendTaskReminderEmail({
          email: task.user.email,
          firstName: task.user.firstName,
          task,
        });

        const reminderSentAt = new Date();

        await prisma.task.update({
          where: { id: task.id },
          data: { reminderSentAt },
        });

        const activity = await activityService.log({
          userId: task.userId,
          actorId: task.userId,
          taskId: task.id,
          categoryId: task.categoryId,
          entityType: 'REMINDER',
          action: 'REMINDER_SENT',
          summary: `Sent a reminder email for "${task.title}".`,
          metadata: {
            reminderAt: task.reminderAt,
            reminderSentAt,
          },
        });

        realtimeService.publish(task.userId, {
          type: 'task.reminder-sent',
          payload: {
            taskId: task.id,
            reminderSentAt,
          },
        });
        realtimeService.publish(task.userId, {
          type: 'activity.logged',
          payload: activity,
        });
      }
    } catch (error) {
      logger.error('Reminder processing failed.', { error });
    } finally {
      this.running = false;
    }
  }
}

module.exports = new ReminderService();
