require('dotenv').config();

const http = require('http');
const app = require('./app');
const prisma = require('./config/database');
const env = require('./config/env');
const logger = require('./config/logger');
const reminderService = require('./services/reminderService');

const server = http.createServer(app);

const start = () => {
  server.listen(env.port, () => {
    logger.info(`API listening on port ${env.port} in ${env.nodeEnv} mode.`);
    reminderService.start();
  });
};

const shutdown = (signal) => {
  logger.info(`Received ${signal}. Starting graceful shutdown.`);

  server.close(async () => {
    reminderService.stop();
    await prisma.$disconnect();
    logger.info('HTTP server closed and Prisma disconnected.');
    process.exit(0);
  });

  setTimeout(() => {
    logger.error('Forced shutdown after timeout.');
    process.exit(1);
  }, 10000).unref();
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', (error) => {
  logger.error('Unhandled promise rejection.', { error });
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception.', { error });
  shutdown('UNCAUGHT_EXCEPTION');
});

start();

module.exports = server;
