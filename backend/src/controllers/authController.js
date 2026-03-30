const authService = require('../services/authService');
const { getRefreshCookieOptions, refreshCookieName } = require('../config/jwt');

const getSessionMetadata = (req) => ({
  ipAddress: req.ip,
  userAgent: req.get('user-agent') || 'unknown',
});

class AuthController {
  async register(req, res, next) {
    try {
      const session = await authService.register(req.body, getSessionMetadata(req));

      res.cookie(refreshCookieName, session.refreshToken, getRefreshCookieOptions());
      res.status(201).json({
        success: true,
        data: {
          user: session.user,
          accessToken: session.accessToken,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async login(req, res, next) {
    try {
      const session = await authService.login(req.body.email, req.body.password, getSessionMetadata(req));

      res.cookie(refreshCookieName, session.refreshToken, getRefreshCookieOptions());
      res.json({
        success: true,
        data: {
          user: session.user,
          accessToken: session.accessToken,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async logout(req, res, next) {
    try {
      const refreshToken = req.cookies[refreshCookieName];

      if (refreshToken) {
        await authService.logout(refreshToken);
      }

      res.clearCookie(refreshCookieName, getRefreshCookieOptions());
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }

  async refresh(req, res, next) {
    try {
      const refreshToken = req.cookies[refreshCookieName];
      const session = await authService.refreshSession(refreshToken, getSessionMetadata(req));

      res.cookie(refreshCookieName, session.refreshToken, getRefreshCookieOptions());
      res.json({
        success: true,
        data: {
          user: session.user,
          accessToken: session.accessToken,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async me(req, res, next) {
    try {
      const user = await authService.getCurrentUser(req.user.id);
      res.json({
        success: true,
        data: user,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AuthController();
