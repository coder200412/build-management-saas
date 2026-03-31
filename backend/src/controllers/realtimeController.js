const jwt = require('jsonwebtoken');
const prisma = require('../config/database');
const env = require('../config/env');
const realtimeService = require('../services/realtimeService');

class RealtimeController {
  async stream(req, res, next) {
    try {
      const rawToken = typeof req.query.token === 'string'
        ? req.query.token
        : req.headers.authorization?.startsWith('Bearer ')
          ? req.headers.authorization.slice(7)
          : '';

      if (!rawToken) {
        res.status(401).json({
          success: false,
          message: 'Authentication token is required.',
        });
        return;
      }

      const decoded = jwt.verify(rawToken, env.jwtAccessSecret);
      const user = await prisma.user.findUnique({
        where: { id: decoded.sub },
        select: {
          id: true,
          isActive: true,
        },
      });

      if (!user || !user.isActive) {
        res.status(401).json({
          success: false,
          message: 'Your session is no longer valid.',
        });
        return;
      }

      realtimeService.subscribe(user.id, req, res);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new RealtimeController();
