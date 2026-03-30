#!/usr/bin/env python3
"""
Task Management SaaS - Project Generator
This script creates the complete project structure with all files
"""

import os
import json

def create_file(path, content):
    """Create a file with the given content, creating parent directories if needed"""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)
    print(f"✓ Created: {path}")

def main():
    print("=" * 60)
    print("Task Management SaaS - Project Generator")
    print("=" * 60)
    print()
    
    base_dir = os.path.dirname(os.path.abspath(__file__))
    
    # ============================================================================
    # ROOT FILES
    # ============================================================================
    
    create_file(os.path.join(base_dir, '.gitignore'), """# Dependencies
node_modules/
/.pnp
.pnp.js

# Testing
/coverage

# Next.js
.next/
out/
build/
dist/

# Production
build/

# Misc
.DS_Store
*.pem

# Debug
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Local env files
.env
.env*.local
.env.development
.env.production

# Vercel
.vercel

# Prisma
prisma/migrations/

# IDEs
.vscode/
.idea/
*.swp
*.swo
*~

# Docker
*.log

# OS
Thumbs.db
""")

    # ============================================================================
    # BACKEND FILES
    # ============================================================================
    
    # Backend package.json
    create_file(os.path.join(base_dir, 'backend', 'package.json'), """{
  "name": "task-management-backend",
  "version": "1.0.0",
  "description": "Task Management SaaS - Backend API",
  "main": "src/server.js",
  "scripts": {
    "dev": "nodemon src/server.js",
    "start": "node src/server.js",
    "prisma:generate": "prisma generate",
    "prisma:migrate": "prisma migrate dev",
    "prisma:studio": "prisma studio",
    "prisma:seed": "node prisma/seed.js"
  },
  "keywords": ["task-management", "express", "prisma", "jwt"],
  "author": "",
  "license": "MIT",
  "dependencies": {
    "@prisma/client": "^5.9.1",
    "bcrypt": "^5.1.1",
    "cors": "^2.8.5",
    "dotenv": "^16.4.1",
    "express": "^4.18.2",
    "express-rate-limit": "^7.1.5",
    "express-validator": "^7.0.1",
    "helmet": "^7.1.0",
    "jsonwebtoken": "^9.0.2",
    "morgan": "^1.10.0",
    "winston": "^3.11.0"
  },
  "devDependencies": {
    "nodemon": "^3.0.3",
    "prisma": "^5.9.1"
  }
}
""")

    # Backend .env.example
    create_file(os.path.join(base_dir, 'backend', '.env.example'), """# Database
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/taskmanagement?schema=public"

# JWT Secrets
JWT_ACCESS_SECRET="your-super-secret-access-key-change-in-production"
JWT_REFRESH_SECRET="your-super-secret-refresh-key-change-in-production"
JWT_ACCESS_EXPIRY="15m"
JWT_REFRESH_EXPIRY="7d"

# Server
PORT=5000
NODE_ENV="development"

# CORS
FRONTEND_URL="http://localhost:3000"

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
""")

    # Prisma Schema
    create_file(os.path.join(base_dir, 'backend', 'prisma', 'schema.prisma'), """// This is your Prisma schema file,
// learn more about it in the docs: https://pris.ly/d/prisma-schema

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role {
  USER
  ADMIN
}

enum TaskStatus {
  TODO
  IN_PROGRESS
  IN_REVIEW
  DONE
}

enum TaskPriority {
  LOW
  MEDIUM
  HIGH
  URGENT
}

model User {
  id            String         @id @default(uuid())
  email         String         @unique
  password      String
  firstName     String
  lastName      String
  role          Role           @default(USER)
  isActive      Boolean        @default(true)
  createdAt     DateTime       @default(now())
  updatedAt     DateTime       @updatedAt
  
  tasks         Task[]
  categories    Category[]
  refreshTokens RefreshToken[]
  createdTasks  Task[]         @relation("TaskCreator")
  
  @@index([email])
  @@map("users")
}

model Category {
  id          String   @id @default(uuid())
  name        String
  color       String   @default("#3B82F6")
  description String?
  userId      String
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  tasks       Task[]
  
  @@unique([userId, name])
  @@index([userId])
  @@map("categories")
}

model Task {
  id          String       @id @default(uuid())
  title       String
  description String?
  status      TaskStatus   @default(TODO)
  priority    TaskPriority @default(MEDIUM)
  dueDate     DateTime?
  position    Int          @default(0)
  userId      String
  categoryId  String?
  createdById String
  createdAt   DateTime     @default(now())
  updatedAt   DateTime     @updatedAt
  
  user        User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  category    Category?    @relation(fields: [categoryId], references: [id], onDelete: SetNull)
  createdBy   User         @relation("TaskCreator", fields: [createdById], references: [id])
  
  @@index([userId])
  @@index([status])
  @@index([categoryId])
  @@index([dueDate])
  @@index([priority])
  @@map("tasks")
}

model RefreshToken {
  id        String   @id @default(uuid())
  token     String   @unique
  userId    String
  expiresAt DateTime
  createdAt DateTime @default(now())
  
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@index([userId])
  @@index([token])
  @@map("refresh_tokens")
}
""")

    # Config files
    create_file(os.path.join(base_dir, 'backend', 'src', 'config', 'logger.js'), """const winston = require('winston');

const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.splat(),
    winston.format.json()
  ),
  defaultMeta: { service: 'task-management-api' },
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
  ],
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple()
    ),
  }));
}

module.exports = logger;
""")

    create_file(os.path.join(base_dir, 'backend', 'src', 'config', 'database.js'), """const { PrismaClient } = require('@prisma/client');
const logger = require('./logger');

const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' 
    ? ['query', 'error', 'warn'] 
    : ['error'],
});

prisma.$connect()
  .then(() => logger.info('Database connected successfully'))
  .catch((error) => logger.error('Database connection failed:', error));

process.on('beforeExit', async () => {
  await prisma.$disconnect();
  logger.info('Database disconnected');
});

module.exports = prisma;
""")

    create_file(os.path.join(base_dir, 'backend', 'src', 'config', 'jwt.js'), """module.exports = {
  access: {
    secret: process.env.JWT_ACCESS_SECRET,
    expiry: process.env.JWT_ACCESS_EXPIRY || '15m',
  },
  refresh: {
    secret: process.env.JWT_REFRESH_SECRET,
    expiry: process.env.JWT_REFRESH_EXPIRY || '7d',
  },
};
""")

    # Middleware
    create_file(os.path.join(base_dir, 'backend', 'src', 'middleware', 'auth.js'), """const jwt = require('jsonwebtoken');
const jwtConfig = require('../config/jwt');
const logger = require('../config/logger');

const auth = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.substring(7);
    
    const decoded = jwt.verify(token, jwtConfig.access.secret);
    
    req.user = {
      id: decoded.userId,
      email: decoded.email,
      role: decoded.role,
    };
    
    next();
  } catch (error) {
    logger.error('Auth middleware error:', error);
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token' });
    }
    
    return res.status(401).json({ error: 'Authentication failed' });
  }
};

module.exports = auth;
""")

    create_file(os.path.join(base_dir, 'backend', 'src', 'middleware', 'rbac.js'), """const logger = require('../config/logger');

const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      logger.error('RBAC middleware: No user object found in request');
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      logger.warn(`RBAC: User ${req.user.email} attempted to access restricted resource. Required: ${allowedRoles}, Has: ${req.user.role}`);
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    next();
  };
};

module.exports = { requireRole };
""")

    create_file(os.path.join(base_dir, 'backend', 'src', 'middleware', 'errorHandler.js'), """const logger = require('../config/logger');

const errorHandler = (err, req, res, next) => {
  logger.error('Error:', {
    message: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
  });

  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Validation Error',
      details: err.details || err.message,
    });
  }

  if (err.code === 'P2002') {
    return res.status(409).json({
      error: 'Duplicate Entry',
      message: 'A record with this value already exists',
    });
  }

  if (err.code === 'P2025') {
    return res.status(404).json({
      error: 'Not Found',
      message: 'The requested resource was not found',
    });
  }

  const statusCode = err.statusCode || 500;
  const message = process.env.NODE_ENV === 'production' 
    ? 'Internal Server Error' 
    : err.message;

  res.status(statusCode).json({
    error: message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = errorHandler;
""")

    create_file(os.path.join(base_dir, 'backend', 'src', 'middleware', 'validate.js'), """const { validationResult } = require('express-validator');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array().map(err => ({
        field: err.path,
        message: err.msg,
      })),
    });
  }
  
  next();
};

module.exports = validate;
""")

    # Utils
    create_file(os.path.join(base_dir, 'backend', 'src', 'utils', 'password.js'), """const bcrypt = require('bcrypt');

const SALT_ROUNDS = 12;

const hashPassword = async (password) => {
  return await bcrypt.hash(password, SALT_ROUNDS);
};

const comparePassword = async (password, hash) => {
  return await bcrypt.compare(password, hash);
};

module.exports = {
  hashPassword,
  comparePassword,
};
""")

    create_file(os.path.join(base_dir, 'backend', 'src', 'utils', 'jwt.js'), """const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const jwtConfig = require('../config/jwt');

const generateAccessToken = (user) => {
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
      role: user.role,
    },
    jwtConfig.access.secret,
    { expiresIn: jwtConfig.access.expiry }
  );
};

const generateRefreshToken = () => {
  return crypto.randomBytes(64).toString('hex');
};

const verifyRefreshToken = async (token, prisma) => {
  const refreshToken = await prisma.refreshToken.findUnique({
    where: { token },
    include: { user: true },
  });

  if (!refreshToken) {
    return null;
  }

  if (new Date() > refreshToken.expiresAt) {
    await prisma.refreshToken.delete({ where: { id: refreshToken.id } });
    return null;
  }

  return refreshToken.user;
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
};
""")

    # Services
    create_file(os.path.join(base_dir, 'backend', 'src', 'services', 'authService.js'), """const prisma = require('../config/database');
const { hashPassword, comparePassword } = require('../utils/password');
const { generateAccessToken, generateRefreshToken } = require('../utils/jwt');
const logger = require('../config/logger');

class AuthService {
  async register(data) {
    const { email, password, firstName, lastName } = data;

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      const error = new Error('User already exists');
      error.statusCode = 409;
      throw error;
    }

    const hashedPassword = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        firstName,
        lastName,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        createdAt: true,
      },
    });

    logger.info(`New user registered: ${email}`);

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken();

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt,
      },
    });

    return { user, accessToken, refreshToken };
  }

  async login(email, password) {
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      const error = new Error('Invalid credentials');
      error.statusCode = 401;
      throw error;
    }

    if (!user.isActive) {
      const error = new Error('Account is deactivated');
      error.statusCode = 403;
      throw error;
    }

    const isPasswordValid = await comparePassword(password, user.password);

    if (!isPasswordValid) {
      const error = new Error('Invalid credentials');
      error.statusCode = 401;
      throw error;
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken();

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt,
      },
    });

    logger.info(`User logged in: ${email}`);

    const { password: _, ...userWithoutPassword } = user;

    return { user: userWithoutPassword, accessToken, refreshToken };
  }

  async logout(refreshToken) {
    await prisma.refreshToken.deleteMany({
      where: { token: refreshToken },
    });

    logger.info('User logged out');
  }

  async refreshAccessToken(refreshToken) {
    const tokenRecord = await prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true },
    });

    if (!tokenRecord) {
      const error = new Error('Invalid refresh token');
      error.statusCode = 401;
      throw error;
    }

    if (new Date() > tokenRecord.expiresAt) {
      await prisma.refreshToken.delete({ where: { id: tokenRecord.id } });
      const error = new Error('Refresh token expired');
      error.statusCode = 401;
      throw error;
    }

    const accessToken = generateAccessToken(tokenRecord.user);

    return { accessToken };
  }
}

module.exports = new AuthService();
""")

    create_file(os.path.join(base_dir, 'backend', 'src', 'services', 'taskService.js'), """const prisma = require('../config/database');
const logger = require('../config/logger');

class TaskService {
  async getTasks(userId, filters = {}) {
    const { status, priority, categoryId, search, page = 1, limit = 50 } = filters;

    const where = { userId };

    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (categoryId) where.categoryId = categoryId;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const skip = (page - 1) * limit;

    const [tasks, total] = await Promise.all([
      prisma.task.findMany({
        where,
        include: {
          category: true,
          createdBy: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
        orderBy: [
          { status: 'asc' },
          { position: 'asc' },
          { createdAt: 'desc' },
        ],
        skip,
        take: parseInt(limit),
      }),
      prisma.task.count({ where }),
    ]);

    return {
      tasks,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getTaskById(taskId, userId) {
    const task = await prisma.task.findFirst({
      where: { id: taskId, userId },
      include: {
        category: true,
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    if (!task) {
      const error = new Error('Task not found');
      error.statusCode = 404;
      throw error;
    }

    return task;
  }

  async createTask(userId, data) {
    const task = await prisma.task.create({
      data: {
        ...data,
        userId,
        createdById: userId,
      },
      include: {
        category: true,
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    logger.info(`Task created: ${task.id} by user ${userId}`);

    return task;
  }

  async updateTask(taskId, userId, data) {
    const existingTask = await prisma.task.findFirst({
      where: { id: taskId, userId },
    });

    if (!existingTask) {
      const error = new Error('Task not found');
      error.statusCode = 404;
      throw error;
    }

    const task = await prisma.task.update({
      where: { id: taskId },
      data,
      include: {
        category: true,
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    logger.info(`Task updated: ${task.id}`);

    return task;
  }

  async deleteTask(taskId, userId) {
    const task = await prisma.task.findFirst({
      where: { id: taskId, userId },
    });

    if (!task) {
      const error = new Error('Task not found');
      error.statusCode = 404;
      throw error;
    }

    await prisma.task.delete({
      where: { id: taskId },
    });

    logger.info(`Task deleted: ${taskId}`);
  }

  async updateTaskPositions(userId, updates) {
    const tasks = await prisma.$transaction(
      updates.map(({ id, status, position }) =>
        prisma.task.updateMany({
          where: { id, userId },
          data: { status, position },
        })
      )
    );

    logger.info(`Task positions updated for user ${userId}`);

    return tasks;
  }
}

module.exports = new TaskService();
""")

    create_file(os.path.join(base_dir, 'backend', 'src', 'services', 'categoryService.js'), """const prisma = require('../config/database');
const logger = require('../config/logger');

class CategoryService {
  async getCategories(userId) {
    return await prisma.category.findMany({
      where: { userId },
      include: {
        _count: {
          select: { tasks: true },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async getCategoryById(categoryId, userId) {
    const category = await prisma.category.findFirst({
      where: { id: categoryId, userId },
      include: {
        _count: {
          select: { tasks: true },
        },
      },
    });

    if (!category) {
      const error = new Error('Category not found');
      error.statusCode = 404;
      throw error;
    }

    return category;
  }

  async createCategory(userId, data) {
    const category = await prisma.category.create({
      data: {
        ...data,
        userId,
      },
    });

    logger.info(`Category created: ${category.id} by user ${userId}`);

    return category;
  }

  async updateCategory(categoryId, userId, data) {
    const existingCategory = await prisma.category.findFirst({
      where: { id: categoryId, userId },
    });

    if (!existingCategory) {
      const error = new Error('Category not found');
      error.statusCode = 404;
      throw error;
    }

    const category = await prisma.category.update({
      where: { id: categoryId },
      data,
    });

    logger.info(`Category updated: ${category.id}`);

    return category;
  }

  async deleteCategory(categoryId, userId) {
    const category = await prisma.category.findFirst({
      where: { id: categoryId, userId },
    });

    if (!category) {
      const error = new Error('Category not found');
      error.statusCode = 404;
      throw error;
    }

    await prisma.category.delete({
      where: { id: categoryId },
    });

    logger.info(`Category deleted: ${categoryId}`);
  }
}

module.exports = new CategoryService();
""")

    create_file(os.path.join(base_dir, 'backend', 'src', 'services', 'userService.js'), """const prisma = require('../config/database');
const { hashPassword } = require('../utils/password');
const logger = require('../config/logger');

class UserService {
  async getAllUsers(page = 1, limit = 50) {
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          isActive: true,
          createdAt: true,
          _count: {
            select: { tasks: true, categories: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: parseInt(limit),
      }),
      prisma.user.count(),
    ]);

    return {
      users,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getUserById(userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: { tasks: true, categories: true },
        },
      },
    });

    if (!user) {
      const error = new Error('User not found');
      error.statusCode = 404;
      throw error;
    }

    return user;
  }

  async updateUser(userId, data) {
    if (data.password) {
      data.password = await hashPassword(data.password);
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        updatedAt: true,
      },
    });

    logger.info(`User updated: ${userId}`);

    return user;
  }

  async deleteUser(userId) {
    await prisma.user.delete({
      where: { id: userId },
    });

    logger.info(`User deleted: ${userId}`);
  }

  async toggleUserStatus(userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      const error = new Error('User not found');
      error.statusCode = 404;
      throw error;
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { isActive: !user.isActive },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
      },
    });

    logger.info(`User status toggled: ${userId} - Active: ${updated.isActive}`);

    return updated;
  }
}

module.exports = new UserService();
""")

    # Controllers
    create_file(os.path.join(base_dir, 'backend', 'src', 'controllers', 'authController.js'), """const authService = require('../services/authService');

class AuthController {
  async register(req, res, next) {
    try {
      const result = await authService.register(req.body);
      
      res.cookie('refreshToken', result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      res.status(201).json({
        user: result.user,
        accessToken: result.accessToken,
      });
    } catch (error) {
      next(error);
    }
  }

  async login(req, res, next) {
    try {
      const { email, password } = req.body;
      const result = await authService.login(email, password);

      res.cookie('refreshToken', result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      res.json({
        user: result.user,
        accessToken: result.accessToken,
      });
    } catch (error) {
      next(error);
    }
  }

  async logout(req, res, next) {
    try {
      const refreshToken = req.cookies.refreshToken || req.body.refreshToken;
      
      if (refreshToken) {
        await authService.logout(refreshToken);
      }

      res.clearCookie('refreshToken');
      res.json({ message: 'Logged out successfully' });
    } catch (error) {
      next(error);
    }
  }

  async refresh(req, res, next) {
    try {
      const refreshToken = req.cookies.refreshToken || req.body.refreshToken;

      if (!refreshToken) {
        return res.status(401).json({ error: 'Refresh token required' });
      }

      const result = await authService.refreshAccessToken(refreshToken);

      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  async me(req, res, next) {
    try {
      res.json({ user: req.user });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AuthController();
""")

    create_file(os.path.join(base_dir, 'backend', 'src', 'controllers', 'taskController.js'), """const taskService = require('../services/taskService');

class TaskController {
  async getTasks(req, res, next) {
    try {
      const filters = {
        status: req.query.status,
        priority: req.query.priority,
        categoryId: req.query.categoryId,
        search: req.query.search,
        page: req.query.page,
        limit: req.query.limit,
      };

      const result = await taskService.getTasks(req.user.id, filters);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  async getTaskById(req, res, next) {
    try {
      const task = await taskService.getTaskById(req.params.id, req.user.id);
      res.json(task);
    } catch (error) {
      next(error);
    }
  }

  async createTask(req, res, next) {
    try {
      const task = await taskService.createTask(req.user.id, req.body);
      res.status(201).json(task);
    } catch (error) {
      next(error);
    }
  }

  async updateTask(req, res, next) {
    try {
      const task = await taskService.updateTask(
        req.params.id,
        req.user.id,
        req.body
      );
      res.json(task);
    } catch (error) {
      next(error);
    }
  }

  async deleteTask(req, res, next) {
    try {
      await taskService.deleteTask(req.params.id, req.user.id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }

  async updatePositions(req, res, next) {
    try {
      const { updates } = req.body;
      await taskService.updateTaskPositions(req.user.id, updates);
      res.json({ message: 'Positions updated successfully' });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new TaskController();
""")

    create_file(os.path.join(base_dir, 'backend', 'src', 'controllers', 'categoryController.js'), """const categoryService = require('../services/categoryService');

class CategoryController {
  async getCategories(req, res, next) {
    try {
      const categories = await categoryService.getCategories(req.user.id);
      res.json(categories);
    } catch (error) {
      next(error);
    }
  }

  async getCategoryById(req, res, next) {
    try {
      const category = await categoryService.getCategoryById(
        req.params.id,
        req.user.id
      );
      res.json(category);
    } catch (error) {
      next(error);
    }
  }

  async createCategory(req, res, next) {
    try {
      const category = await categoryService.createCategory(
        req.user.id,
        req.body
      );
      res.status(201).json(category);
    } catch (error) {
      next(error);
    }
  }

  async updateCategory(req, res, next) {
    try {
      const category = await categoryService.updateCategory(
        req.params.id,
        req.user.id,
        req.body
      );
      res.json(category);
    } catch (error) {
      next(error);
    }
  }

  async deleteCategory(req, res, next) {
    try {
      await categoryService.deleteCategory(req.params.id, req.user.id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new CategoryController();
""")

    create_file(os.path.join(base_dir, 'backend', 'src', 'controllers', 'userController.js'), """const userService = require('../services/userService');

class UserController {
  async getAllUsers(req, res, next) {
    try {
      const { page, limit } = req.query;
      const result = await userService.getAllUsers(page, limit);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  async getUserById(req, res, next) {
    try {
      const user = await userService.getUserById(req.params.id);
      res.json(user);
    } catch (error) {
      next(error);
    }
  }

  async updateUser(req, res, next) {
    try {
      const user = await userService.updateUser(req.params.id, req.body);
      res.json(user);
    } catch (error) {
      next(error);
    }
  }

  async deleteUser(req, res, next) {
    try {
      await userService.deleteUser(req.params.id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }

  async toggleUserStatus(req, res, next) {
    try {
      const user = await userService.toggleUserStatus(req.params.id);
      res.json(user);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new UserController();
""")

    # Routes
    create_file(os.path.join(base_dir, 'backend', 'src', 'routes', 'authRoutes.js'), """const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');

const router = express.Router();

router.post(
  '/register',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 8 }),
    body('firstName').trim().notEmpty(),
    body('lastName').trim().notEmpty(),
    validate,
  ],
  authController.register
);

router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty(),
    validate,
  ],
  authController.login
);

router.post('/logout', authController.logout);

router.post('/refresh', authController.refresh);

router.get('/me', auth, authController.me);

module.exports = router;
""")

    create_file(os.path.join(base_dir, 'backend', 'src', 'routes', 'taskRoutes.js'), """const express = require('express');
const { body, param, query } = require('express-validator');
const taskController = require('../controllers/taskController');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');

const router = express.Router();

router.use(auth);

router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    validate,
  ],
  taskController.getTasks
);

router.get(
  '/:id',
  [param('id').isUUID(), validate],
  taskController.getTaskById
);

router.post(
  '/',
  [
    body('title').trim().notEmpty().isLength({ max: 200 }),
    body('description').optional().trim(),
    body('status').optional().isIn(['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE']),
    body('priority').optional().isIn(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
    body('dueDate').optional().isISO8601(),
    body('categoryId').optional().isUUID(),
    validate,
  ],
  taskController.createTask
);

router.patch(
  '/:id',
  [
    param('id').isUUID(),
    body('title').optional().trim().notEmpty().isLength({ max: 200 }),
    body('description').optional().trim(),
    body('status').optional().isIn(['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE']),
    body('priority').optional().isIn(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
    body('dueDate').optional().isISO8601(),
    body('categoryId').optional().isUUID(),
    validate,
  ],
  taskController.updateTask
);

router.delete(
  '/:id',
  [param('id').isUUID(), validate],
  taskController.deleteTask
);

router.post(
  '/positions',
  [body('updates').isArray(), validate],
  taskController.updatePositions
);

module.exports = router;
""")

    create_file(os.path.join(base_dir, 'backend', 'src', 'routes', 'categoryRoutes.js'), """const express = require('express');
const { body, param } = require('express-validator');
const categoryController = require('../controllers/categoryController');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');

const router = express.Router();

router.use(auth);

router.get('/', categoryController.getCategories);

router.get(
  '/:id',
  [param('id').isUUID(), validate],
  categoryController.getCategoryById
);

router.post(
  '/',
  [
    body('name').trim().notEmpty().isLength({ max: 100 }),
    body('description').optional().trim(),
    body('color').optional().matches(/^#[0-9A-F]{6}$/i),
    validate,
  ],
  categoryController.createCategory
);

router.patch(
  '/:id',
  [
    param('id').isUUID(),
    body('name').optional().trim().notEmpty().isLength({ max: 100 }),
    body('description').optional().trim(),
    body('color').optional().matches(/^#[0-9A-F]{6}$/i),
    validate,
  ],
  categoryController.updateCategory
);

router.delete(
  '/:id',
  [param('id').isUUID(), validate],
  categoryController.deleteCategory
);

module.exports = router;
""")

    create_file(os.path.join(base_dir, 'backend', 'src', 'routes', 'userRoutes.js'), """const express = require('express');
const { body, param, query } = require('express-validator');
const userController = require('../controllers/userController');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');

const router = express.Router();

router.use(auth);
router.use(requireRole('ADMIN'));

router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    validate,
  ],
  userController.getAllUsers
);

router.get(
  '/:id',
  [param('id').isUUID(), validate],
  userController.getUserById
);

router.patch(
  '/:id',
  [
    param('id').isUUID(),
    body('firstName').optional().trim().notEmpty(),
    body('lastName').optional().trim().notEmpty(),
    body('email').optional().isEmail().normalizeEmail(),
    body('role').optional().isIn(['USER', 'ADMIN']),
    body('password').optional().isLength({ min: 8 }),
    validate,
  ],
  userController.updateUser
);

router.delete(
  '/:id',
  [param('id').isUUID(), validate],
  userController.deleteUser
);

router.patch(
  '/:id/toggle-status',
  [param('id').isUUID(), validate],
  userController.toggleUserStatus
);

module.exports = router;
""")

    # Main server file
    create_file(os.path.join(base_dir, 'backend', 'src', 'server.js'), """require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const cookieParser = require('cookie-parser');

const logger = require('./config/logger');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const taskRoutes = require('./routes/taskRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const userRoutes = require('./routes/userRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: 'Too many requests from this IP, please try again later.',
});
app.use('/api/', limiter);

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Logging middleware
app.use(morgan('combined', {
  stream: {
    write: (message) => logger.http(message.trim()),
  },
}));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/users', userRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handler
app.use(errorHandler);

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(() => {
    logger.info('Process terminated');
    process.exit(0);
  });
});

const server = app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT} in ${process.env.NODE_ENV} mode`);
});

module.exports = app;
""")

    # Add cookie-parser to package.json
    # Prisma seed file
    create_file(os.path.join(base_dir, 'backend', 'prisma', 'seed.js'), """const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Create admin user
  const adminPassword = await bcrypt.hash('admin123456', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@taskmanager.com' },
    update: {},
    create: {
      email: 'admin@taskmanager.com',
      password: adminPassword,
      firstName: 'Admin',
      lastName: 'User',
      role: 'ADMIN',
    },
  });

  console.log('Admin user created:', admin.email);

  // Create demo user
  const userPassword = await bcrypt.hash('demo123456', 12);
  const user = await prisma.user.upsert({
    where: { email: 'demo@taskmanager.com' },
    update: {},
    create: {
      email: 'demo@taskmanager.com',
      password: userPassword,
      firstName: 'Demo',
      lastName: 'User',
      role: 'USER',
    },
  });

  console.log('Demo user created:', user.email);

  // Create categories
  const categories = await Promise.all([
    prisma.category.create({
      data: {
        name: 'Work',
        color: '#3B82F6',
        description: 'Work-related tasks',
        userId: user.id,
      },
    }),
    prisma.category.create({
      data: {
        name: 'Personal',
        color: '#10B981',
        description: 'Personal tasks',
        userId: user.id,
      },
    }),
    prisma.category.create({
      data: {
        name: 'Urgent',
        color: '#EF4444',
        description: 'Urgent tasks',
        userId: user.id,
      },
    }),
  ]);

  console.log(`Created ${categories.length} categories`);

  // Create sample tasks
  const tasks = await Promise.all([
    prisma.task.create({
      data: {
        title: 'Complete project documentation',
        description: 'Write comprehensive documentation for the task management system',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        userId: user.id,
        createdById: user.id,
        categoryId: categories[0].id,
        position: 0,
      },
    }),
    prisma.task.create({
      data: {
        title: 'Review pull requests',
        description: 'Review and merge pending pull requests',
        status: 'TODO',
        priority: 'MEDIUM',
        userId: user.id,
        createdById: user.id,
        categoryId: categories[0].id,
        position: 1,
      },
    }),
    prisma.task.create({
      data: {
        title: 'Update dependencies',
        description: 'Update all npm packages to latest versions',
        status: 'TODO',
        priority: 'LOW',
        userId: user.id,
        createdById: user.id,
        categoryId: categories[0].id,
        position: 2,
      },
    }),
    prisma.task.create({
      data: {
        title: 'Buy groceries',
        description: 'Weekly grocery shopping',
        status: 'TODO',
        priority: 'MEDIUM',
        userId: user.id,
        createdById: user.id,
        categoryId: categories[1].id,
        position: 0,
      },
    }),
  ]);

  console.log(`Created ${tasks.length} sample tasks`);

  console.log('Seeding completed!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
""")

    # Backend Dockerfile
    create_file(os.path.join(base_dir, 'backend', 'Dockerfile'), """FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma/

RUN npm ci

COPY . .

RUN npx prisma generate

FROM node:20-alpine

WORKDIR /app

RUN apk add --no-cache dumb-init

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma
COPY . .

RUN mkdir -p logs && chown -R node:node /app

USER node

EXPOSE 5000

CMD ["dumb-init", "node", "src/server.js"]
""")

    # ============================================================================
    # FRONTEND FILES
    # ============================================================================

    print("\n" + "=" * 60)
    print("Creating Frontend Files...")
    print("=" * 60 + "\n")

    # Frontend package.json
    create_file(os.path.join(base_dir, 'frontend', 'package.json'), """{
  "name": "task-management-frontend",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  },
  "dependencies": {
    "next": "^14.1.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "axios": "^1.6.5",
    "@dnd-kit/core": "^6.1.0",
    "@dnd-kit/sortable": "^8.0.0",
    "@dnd-kit/utilities": "^3.2.2",
    "react-hook-form": "^7.49.3",
    "zod": "^3.22.4",
    "@hookform/resolvers": "^3.3.4",
    "date-fns": "^3.3.1",
    "lucide-react": "^0.316.0",
    "sonner": "^1.3.1",
    "clsx": "^2.1.0",
    "tailwind-merge": "^2.2.1"
  },
  "devDependencies": {
    "typescript": "^5.3.3",
    "@types/node": "^20.11.5",
    "@types/react": "^18.2.48",
    "@types/react-dom": "^18.2.18",
    "autoprefixer": "^10.4.17",
    "postcss": "^8.4.33",
    "tailwindcss": "^3.4.1",
    "eslint": "^8.56.0",
    "eslint-config-next": "^14.1.0"
  }
}
""")

    # Frontend .env.example
    create_file(os.path.join(base_dir, 'frontend', '.env.example'), """NEXT_PUBLIC_API_URL=http://localhost:5000/api
""")

    # Next.js config
    create_file(os.path.join(base_dir, 'frontend', 'next.config.js'), """/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
}

module.exports = nextConfig
""")

    # Tailwind config
    create_file(os.path.join(base_dir, 'frontend', 'tailwind.config.js'), """/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
          950: '#172554',
        },
      },
    },
  },
  plugins: [],
}
""")

    # PostCSS config
    create_file(os.path.join(base_dir, 'frontend', 'postcss.config.js'), """module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
""")

    # TypeScript config
    create_file(os.path.join(base_dir, 'frontend', 'tsconfig.json'), """{
  "compilerOptions": {
    "target": "es5",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
""")

    # Global CSS
    create_file(os.path.join(base_dir, 'frontend', 'src', 'app', 'globals.css'), """@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 222.2 84% 4.9%;
  }

  .dark {
    --background: 222.2 84% 4.9%;
    --foreground: 210 40% 98%;
  }

  * {
    @apply border-border;
  }

  body {
    @apply bg-gray-50 text-gray-900;
  }
}

@layer components {
  .btn {
    @apply px-4 py-2 rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2;
  }

  .btn-primary {
    @apply bg-primary-600 text-white hover:bg-primary-700 focus:ring-primary-500;
  }

  .btn-secondary {
    @apply bg-gray-200 text-gray-900 hover:bg-gray-300 focus:ring-gray-500;
  }

  .btn-danger {
    @apply bg-red-600 text-white hover:bg-red-700 focus:ring-red-500;
  }

  .input {
    @apply w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent;
  }

  .card {
    @apply bg-white rounded-lg shadow-sm border border-gray-200 p-6;
  }
}
""")

    # Types
    create_file(os.path.join(base_dir, 'frontend', 'src', 'types', 'index.ts'), """export type Role = 'USER' | 'ADMIN';

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';

export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface Category {
  id: string;
  name: string;
  color: string;
  description?: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
  _count?: {
    tasks: number;
  };
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string;
  position: number;
  userId: string;
  categoryId?: string;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  category?: Category;
  createdBy?: User;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface TasksResponse {
  tasks: Task[];
  pagination: PaginationMeta;
}
""")

    # API Client
    create_file(os.path.join(base_dir, 'frontend', 'src', 'lib', 'api.ts'), """import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

let accessToken: string | null = null;

export const setAccessToken = (token: string | null) => {
  accessToken = token;
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common['Authorization'];
  }
};

export const getAccessToken = () => accessToken;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const { data } = await api.post('/auth/refresh');
        setAccessToken(data.accessToken);
        originalRequest.headers['Authorization'] = `Bearer ${data.accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        setAccessToken(null);
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
""")

    # Utils
    create_file(os.path.join(base_dir, 'frontend', 'src', 'lib', 'utils.ts'), """import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date) {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(date: string | Date) {
  return new Date(date).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getPriorityColor(priority: string): string {
  switch (priority) {
    case 'LOW':
      return 'text-green-600 bg-green-50';
    case 'MEDIUM':
      return 'text-blue-600 bg-blue-50';
    case 'HIGH':
      return 'text-orange-600 bg-orange-50';
    case 'URGENT':
      return 'text-red-600 bg-red-50';
    default:
      return 'text-gray-600 bg-gray-50';
  }
}

export function getStatusColor(status: string): string {
  switch (status) {
    case 'TODO':
      return 'text-gray-600 bg-gray-100';
    case 'IN_PROGRESS':
      return 'text-blue-600 bg-blue-100';
    case 'IN_REVIEW':
      return 'text-purple-600 bg-purple-100';
    case 'DONE':
      return 'text-green-600 bg-green-100';
    default:
      return 'text-gray-600 bg-gray-100';
  }
}
""")

    # Auth Context
    create_file(os.path.join(base_dir, 'frontend', 'src', 'lib', 'auth-context.tsx'), """'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api, { setAccessToken } from './api';
import type { User } from '@/types';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
}

interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
    } catch (error) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    const { data } = await api.post('/auth/login', { email, password });
    setAccessToken(data.accessToken);
    setUser(data.user);
    router.push('/dashboard');
  };

  const register = async (registerData: RegisterData) => {
    const { data } = await api.post('/auth/register', registerData);
    setAccessToken(data.accessToken);
    setUser(data.user);
    router.push('/dashboard');
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setAccessToken(null);
      setUser(null);
      router.push('/login');
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
""")

    # Hooks
    create_file(os.path.join(base_dir, 'frontend', 'src', 'hooks', 'useTasks.ts'), """import { useState, useEffect } from 'react';
import api from '@/lib/api';
import type { Task, TasksResponse } from '@/types';

interface UseTasksOptions {
  status?: string;
  priority?: string;
  categoryId?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export function useTasks(options: UseTasksOptions = {}) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [pagination, setPagination] = useState<TasksResponse['pagination'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const { data } = await api.get<TasksResponse>('/tasks', { params: options });
      setTasks(data.tasks);
      setPagination(data.pagination);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to fetch tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [JSON.stringify(options)]);

  const createTask = async (data: Partial<Task>) => {
    const response = await api.post<Task>('/tasks', data);
    setTasks((prev) => [response.data, ...prev]);
    return response.data;
  };

  const updateTask = async (id: string, data: Partial<Task>) => {
    const response = await api.patch<Task>(`/tasks/${id}`, data);
    setTasks((prev) => prev.map((task) => (task.id === id ? response.data : task)));
    return response.data;
  };

  const deleteTask = async (id: string) => {
    await api.delete(`/tasks/${id}`);
    setTasks((prev) => prev.filter((task) => task.id !== id));
  };

  return {
    tasks,
    pagination,
    loading,
    error,
    refetch: fetchTasks,
    createTask,
    updateTask,
    deleteTask,
  };
}
""")

    create_file(os.path.join(base_dir, 'frontend', 'src', 'hooks', 'useCategories.ts'), """import { useState, useEffect } from 'react';
import api from '@/lib/api';
import type { Category } from '@/types';

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const { data } = await api.get<Category[]>('/categories');
      setCategories(data);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to fetch categories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const createCategory = async (data: Partial<Category>) => {
    const response = await api.post<Category>('/categories', data);
    setCategories((prev) => [...prev, response.data]);
    return response.data;
  };

  const updateCategory = async (id: string, data: Partial<Category>) => {
    const response = await api.patch<Category>(`/categories/${id}`, data);
    setCategories((prev) => prev.map((cat) => (cat.id === id ? response.data : cat)));
    return response.data;
  };

  const deleteCategory = async (id: string) => {
    await api.delete(`/categories/${id}`);
    setCategories((prev) => prev.filter((cat) => cat.id !== id));
  };

  return {
    categories,
    loading,
    error,
    refetch: fetchCategories,
    createCategory,
    updateCategory,
    deleteCategory,
  };
}
""")

    # Continue with file generation in part 2...
    print("\n" + "=" * 60)
    print(f"Generated backend files successfully!")
    print("=" * 60 + "\n")
    
    return True

if __name__ == '__main__':
    try:
        main()
        print("\n✅ Project generation completed successfully!")
        print("\nNext steps:")
        print("1. cd backend && npm install")
        print("2. cd backend && cp .env.example .env (then edit .env with your settings)")
        print("3. cd backend && npx prisma migrate dev --name init")
        print("4. cd backend && npm run prisma:seed")
        print("5. cd backend && npm run dev")
        print("\n6. cd frontend && npm install")
        print("7. cd frontend && cp .env.example .env.local")
        print("8. cd frontend && npm run dev")
        print("\nThen continue generating remaining frontend components...")
    except Exception as e:
        print(f"\n❌ Error: {e}")
        raise
