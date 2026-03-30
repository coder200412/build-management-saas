const { PrismaClient } = require('@prisma/client');
const env = require('./env');

const prisma = global.__taskForgePrisma
  || new PrismaClient({
    log: env.nodeEnv === 'development' ? ['warn', 'error'] : ['error'],
  });

if (env.nodeEnv !== 'production') {
  global.__taskForgePrisma = prisma;
}

module.exports = prisma;
