const jwt = require('jsonwebtoken');
const prisma = require('../config/database');
const env = require('../config/env');
const { createHttpError } = require('../utils/httpError');

const auth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw createHttpError(401, 'Authentication token is required.');
    }

    const token = authHeader.slice(7);
    const decoded = jwt.verify(token, env.jwtAccessSecret);

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      throw createHttpError(401, 'Your session is no longer valid.');
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      next(createHttpError(401, 'Your access token has expired.'));
      return;
    }

    if (error.name === 'JsonWebTokenError') {
      next(createHttpError(401, 'The access token is invalid.'));
      return;
    }

    next(error);
  }
};

module.exports = auth;
