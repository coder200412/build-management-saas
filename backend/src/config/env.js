const requiredVariables = ['DATABASE_URL', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'];

for (const key of requiredVariables) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

const toNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const toBoolean = (value, fallback) => {
  if (value === undefined) {
    return fallback;
  }

  if (typeof value === 'boolean') {
    return value;
  }

  const normalized = String(value).trim().toLowerCase();

  if (['true', '1', 'yes', 'y', 'on'].includes(normalized)) {
    return true;
  }

  if (['false', '0', 'no', 'n', 'off'].includes(normalized)) {
    return false;
  }

  return fallback;
};

const splitOrigins = (value) =>
  value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

const getDefaultRpId = (origins) => {
  try {
    return new URL(origins[0] || 'http://localhost:3000').hostname;
  } catch {
    return 'localhost';
  }
};

const corsOrigins = splitOrigins(process.env.CORS_ORIGIN || 'http://localhost:3000');
const webauthnOrigins = splitOrigins(process.env.WEBAUTHN_ORIGINS || corsOrigins.join(','));

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: toNumber(process.env.PORT, 5000),
  databaseUrl: process.env.DATABASE_URL,
  corsOrigins,
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET,
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET,
  accessTokenTtl: process.env.ACCESS_TOKEN_TTL || '15m',
  refreshTokenTtlDays: toNumber(process.env.REFRESH_TOKEN_TTL_DAYS, 7),
  rateLimitWindowMs: toNumber(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
  rateLimitMax: toNumber(process.env.RATE_LIMIT_MAX, 200),
  authRateLimitMax: toNumber(process.env.AUTH_RATE_LIMIT_MAX, 20),
  logLevel: process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: toNumber(process.env.SMTP_PORT, 587),
  smtpSecure: toBoolean(process.env.SMTP_SECURE, false),
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  emailFrom: process.env.EMAIL_FROM || '',
  appName: process.env.APP_NAME || 'TaskForge',
  verificationCodeTtlMinutes: toNumber(process.env.VERIFICATION_CODE_TTL_MINUTES, 10),
  verificationResendCooldownSeconds: toNumber(process.env.VERIFICATION_RESEND_COOLDOWN_SECONDS, 30),
  verificationMaxAttempts: toNumber(process.env.VERIFICATION_MAX_ATTEMPTS, 5),
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
  openaiBaseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
  webauthnRpName: process.env.WEBAUTHN_RP_NAME || (process.env.APP_NAME || 'TaskForge'),
  webauthnRpId: process.env.WEBAUTHN_RP_ID || getDefaultRpId(webauthnOrigins),
  webauthnOrigins,
  passkeyChallengeTtlMinutes: toNumber(process.env.PASSKEY_CHALLENGE_TTL_MINUTES, 5),
  remindersEnabled: toBoolean(process.env.REMINDERS_ENABLED, true),
  reminderPollIntervalMs: toNumber(process.env.REMINDER_POLL_INTERVAL_MS, 60 * 1000),
};
