const authService = require('../services/authService');
const { getRefreshCookieOptions, refreshCookieName } = require('../config/jwt');

const getSessionMetadata = (req) => ({
  ipAddress: req.ip,
  userAgent: req.get('user-agent') || 'unknown',
});

class AuthController {
  async register(req, res, next) {
    try {
      const challenge = await authService.register(req.body, getSessionMetadata(req));
      res.status(201).json({
        success: true,
        message: `We sent a verification code to ${challenge.maskedEmail}.`,
        data: challenge,
      });
    } catch (error) {
      next(error);
    }
  }

  async login(req, res, next) {
    try {
      const challenge = await authService.login(req.body.email, req.body.password, getSessionMetadata(req));
      res.json({
        success: true,
        message: challenge.purpose === 'LOGIN'
          ? `We sent a sign-in code to ${challenge.maskedEmail}.`
          : `Your email is not verified yet. We sent a verification code to ${challenge.maskedEmail}.`,
        data: challenge,
      });
    } catch (error) {
      next(error);
    }
  }

  async googleRegister(req, res, next) {
    try {
      const result = await authService.registerWithGoogle(req.body.code, req.body.redirectUri);

      res.clearCookie(refreshCookieName, getRefreshCookieOptions());
      res.status(201).json({
        success: true,
        message: `Google account created. We sent a confirmation email to ${result.maskedEmail}. Please sign in to continue.`,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async googleLogin(req, res, next) {
    try {
      const session = await authService.loginWithGoogle(
        req.body.code,
        req.body.redirectUri,
        getSessionMetadata(req)
      );

      res.cookie(refreshCookieName, session.refreshToken, getRefreshCookieOptions());
      res.json({
        success: true,
        message: 'Google sign-in completed successfully.',
        data: {
          user: session.user,
          accessToken: session.accessToken,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async verifyCode(req, res, next) {
    try {
      const result = await authService.verifyChallenge(req.body.challengeId, req.body.code, getSessionMetadata(req));

      if (result.purpose === 'LOGIN') {
        res.cookie(refreshCookieName, result.refreshToken, getRefreshCookieOptions());
        res.json({
          success: true,
          message: 'Sign-in verification completed successfully.',
          data: {
            purpose: result.purpose,
            user: result.user,
            accessToken: result.accessToken,
          },
        });
        return;
      }

      res.clearCookie(refreshCookieName, getRefreshCookieOptions());
      res.json({
        success: true,
        message: 'Email verified successfully. Your account has been created. Please sign in to continue.',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async resendCode(req, res, next) {
    try {
      const challenge = await authService.resendChallenge(req.body.challengeId);

      res.json({
        success: true,
        message: `A new verification code was sent to ${challenge.maskedEmail}.`,
        data: challenge,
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
