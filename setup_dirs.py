import os

directories = [
    'backend/src/controllers',
    'backend/src/middleware',
    'backend/src/routes',
    'backend/src/services',
    'backend/src/utils',
    'backend/src/config',
    'backend/prisma',
    'backend/logs',
    'frontend/src/app/auth',
    'frontend/src/app/dashboard',
    'frontend/src/app/api',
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
]

print('Creating project directory structure...\n')

for directory in directories:
    try:
        os.makedirs(directory, exist_ok=True)
        print(f'✓ Created: {directory}')
    except Exception as e:
        print(f'✗ Failed to create {directory}: {e}')

print('\n✓ Directory structure created successfully!')
print('\nBackend structure:')
print('  backend/src/')
print('    ├── controllers/')
print('    ├── middleware/')
print('    ├── routes/')
print('    ├── services/')
print('    ├── utils/')
print('    └── config/')
print('  backend/prisma/')
print('  backend/logs/')

print('\nFrontend structure:')
print('  frontend/src/')
print('    ├── app/')
print('    │   ├── (auth)/')
print('    │   ├── (dashboard)/')
print('    │   └── api/')
print('    ├── components/')
print('    │   ├── ui/')
print('    │   ├── layout/')
print('    │   ├── auth/')
print('    │   ├── tasks/')
print('    │   └── kanban/')
print('    ├── lib/')
print('    ├── hooks/')
print('    ├── types/')
print('    └── public/')

print('\nWorkflows:')
print('  .github/workflows/')
