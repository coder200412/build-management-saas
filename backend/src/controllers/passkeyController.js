const passkeyService = require('../services/passkeyService');
const { getRefreshCookieOptions, refreshCookieName } = require('../config/jwt');

const getSessionMetadata = (req) => ({
  ipAddress: req.ip,
  userAgent: req.get('user-agent') || 'unknown',
});

class PasskeyController {
  async getRegistrationOptions(req, res, next) {
    try {
      const options = await passkeyService.getRegistrationOptions(req.user.id);

      res.json({
        success: true,
        data: options,
      });
    } catch (error) {
      next(error);
    }
  }

  async verifyRegistration(req, res, next) {
    try {
      const passkey = await passkeyService.verifyRegistration(req.user.id, req.body.response);

      res.status(201).json({
        success: true,
        message: 'Passkey registered successfully.',
        data: passkey,
      });
    } catch (error) {
      next(error);
    }
  }

  async getAuthenticationOptions(req, res, next) {
    try {
      const options = await passkeyService.getAuthenticationOptions();

      res.json({
        success: true,
        data: options,
      });
    } catch (error) {
      next(error);
    }
  }

  async verifyAuthentication(req, res, next) {
    try {
      const session = await passkeyService.verifyAuthentication(req.body.response, getSessionMetadata(req));

      res.cookie(refreshCookieName, session.refreshToken, getRefreshCookieOptions());
      res.json({
        success: true,
        message: 'Passkey sign-in completed successfully.',
        data: {
          user: session.user,
          accessToken: session.accessToken,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async listPasskeys(req, res, next) {
    try {
      const passkeys = await passkeyService.listPasskeys(req.user.id);

      res.json({
        success: true,
        data: passkeys,
      });
    } catch (error) {
      next(error);
    }
  }

  async deletePasskey(req, res, next) {
    try {
      await passkeyService.deletePasskey(req.user.id, req.params.id);

      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new PasskeyController();
