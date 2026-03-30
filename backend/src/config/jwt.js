const env = require('./env');

const refreshCookieName = 'refreshToken';

const getRefreshCookieOptions = () => ({
  httpOnly: true,
  secure: env.nodeEnv === 'production',
  sameSite: 'lax',
  path: '/api/auth',
  maxAge: env.refreshTokenTtlDays * 24 * 60 * 60 * 1000,
});

module.exports = {
  refreshCookieName,
  getRefreshCookieOptions,
};
