const { PrismaClient } = require('@prisma/client');
const { hashPassword } = require('../src/utils/password');

const prisma = new PrismaClient();

async function seedUser(email, firstName, lastName, role, plainPassword) {
  const passwordHash = await hashPassword(plainPassword);

  return prisma.user.upsert({
    where: { email },
    update: {
      firstName,
      lastName,
      role,
      isActive: true,
      isEmailVerified: true,
      emailVerifiedAt: new Date(),
      passwordHash,
    },
    create: {
      email,
      firstName,
      lastName,
      role,
      isActive: true,
      isEmailVerified: true,
      emailVerifiedAt: new Date(),
      passwordHash,
    },
  });
}

async function seedCategories(userId, categories) {
  const existingCount = await prisma.category.count({ where: { userId } });

  if (existingCount > 0) {
    return prisma.category.findMany({ where: { userId } });
  }

  return Promise.all(
    categories.map((category) =>
      prisma.category.create({
        data: {
          ...category,
          userId,
        },
      })
    )
  );
}

async function seedTasks(userId, createdById, categories) {
  const existingCount = await prisma.task.count({ where: { userId } });

  if (existingCount > 0) {
    return;
  }

  const categoryMap = Object.fromEntries(categories.map((category) => [category.name, category.id]));

  await prisma.task.createMany({
    data: [
      {
        title: 'Launch onboarding checklist',
        description: 'Finalize tenant onboarding messaging, invite flow, and analytics tracking.',
        status: 'TODO',
        priority: 'HIGH',
        dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
        reminderAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        position: 0,
        userId,
        createdById,
        categoryId: categoryMap.Product,
      },
      {
        title: 'Review security headers',
        description: 'Confirm cookie settings, rate limiting, and auth hardening before release.',
        status: 'IN_PROGRESS',
        priority: 'URGENT',
        dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
        reminderAt: new Date(Date.now() + 12 * 60 * 60 * 1000),
        position: 0,
        userId,
        createdById,
        categoryId: categoryMap.Operations,
      },
      {
        title: 'Prepare admin metrics dashboard',
        description: 'Add user growth, overdue task counts, and engagement trend cards.',
        status: 'IN_REVIEW',
        priority: 'MEDIUM',
        dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        reminderAt: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
        position: 0,
        userId,
        createdById,
        categoryId: categoryMap.Analytics,
      },
      {
        title: 'Ship Kanban experience',
        description: 'Polish keyboard and pointer drag interactions for the board.',
        status: 'DONE',
        priority: 'MEDIUM',
        dueDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        reminderAt: null,
        position: 0,
        userId,
        createdById,
        categoryId: categoryMap.Product,
      },
    ],
  });
}

async function main() {
  const admin = await seedUser(
    'admin@taskforge.dev',
    'Admin',
    'Owner',
    'ADMIN',
    'Admin@12345'
  );

  const member = await seedUser(
    'user@taskforge.dev',
    'Ava',
    'Member',
    'USER',
    'User@12345'
  );

  const adminCategories = await seedCategories(admin.id, [
    { name: 'Product', color: '#1D4ED8', description: 'Product and delivery work.' },
    { name: 'Operations', color: '#0F766E', description: 'Security, reliability, and ops.' },
    { name: 'Analytics', color: '#B45309', description: 'Reporting and data work.' },
  ]);

  const memberCategories = await seedCategories(member.id, [
    { name: 'Product', color: '#7C3AED', description: 'Feature work and backlog items.' },
    { name: 'Personal', color: '#DB2777', description: 'Personal productivity and reminders.' },
  ]);

  await seedTasks(admin.id, admin.id, adminCategories);
  await seedTasks(member.id, member.id, memberCategories);

  console.log('Seed completed successfully.');
  console.log('Admin login: admin@taskforge.dev / Admin@12345');
  console.log('User login: user@taskforge.dev / User@12345');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
