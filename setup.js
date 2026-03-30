const fs = require('fs');
const path = require('path');

const directories = [
  'backend/src/controllers',
  'backend/src/middleware',
  'backend/src/routes',
  'backend/src/services',
  'backend/src/utils',
  'backend/src/config',
  'backend/prisma',
  'backend/logs',
  'frontend/src/app',
  'frontend/src/components/ui',
  'frontend/src/components/layout',
  'frontend/src/components/auth',
  'frontend/src/components/tasks',
  'frontend/src/components/kanban',
  'frontend/src/lib',
  'frontend/src/hooks',
  'frontend/src/types',
  'frontend/public',
  '.github/workflows'
];

console.log('Creating directory structure...');

directories.forEach(dir => {
  const fullPath = path.join(process.cwd(), dir);
  fs.mkdirSync(fullPath, { recursive: true });
  console.log(`Created: ${dir}`);
});

console.log('\nDirectory structure created successfully!');
