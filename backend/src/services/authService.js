const prisma = require('../config/database');
const env = require('../config/env');
const emailService = require('./emailService');
const { comparePassword, hashPassword } = require('../utils/password');
const {
  generateVerificationCode,
  getChallengeExpiryDate,
  hashVerificationCode,
  maskEmail,
} = require('../utils/authChallenge');
const { createHttpError } = require('../utils/httpError');
const { generateAccessToken, generateRefreshToken, hashRefreshToken } = require('../utils/jwt');

const publicUserSelect = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  role: true,
  isActive: true,
  isEmailVerified: true,
  emailVerifiedAt: true,
  createdAt: true,
  updatedAt: true,
};

const challengeUserSelect = {
  ...publicUserSelect,
  passwordHash: true,
};

class AuthService {
  async register(data) {
    const existingUser = await prisma.user.findUnique({
      where: { email: data.email },
      select: {
        id: true,
        isActive: true,
        isEmailVerified: true,
      },
    });

    if (existingUser?.isEmailVerified) {
      throw createHttpError(409, 'An account with this email already exists.');
    }

    if (existingUser && !existingUser.isActive) {
      throw createHttpError(403, 'This account has been disabled.');
    }

    const passwordHash = await hashPassword(data.password);

    return this.issueChallenge({
      purpose: 'REGISTER',
      email: data.email,
      firstName: data.firstName,
      lastName: data.lastName,
      passwordHash,
      userId: existingUser?.id || null,
      invalidateWhere: {
        email: data.email,
        purpose: 'REGISTER',
        consumedAt: null,
      },
    });
  }

  async login(email, password) {
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        ...publicUserSelect,
        passwordHash: true,
      },
    });

    if (!user) {
      throw createHttpError(401, 'Invalid email or password.');
    }

    if (!user.isActive) {
      throw createHttpError(403, 'This account has been disabled.');
    }

    const isValidPassword = await comparePassword(password, user.passwordHash);

    if (!isValidPassword) {
      throw createHttpError(401, 'Invalid email or password.');
    }

    if (!user.isEmailVerified) {
      return this.issueChallenge({
        purpose: 'REGISTER',
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        passwordHash: user.passwordHash,
        userId: user.id,
        invalidateWhere: {
          email: user.email,
          purpose: 'REGISTER',
          consumedAt: null,
        },
      });
    }

    const { passwordHash, ...safeUser } = user;

    return this.issueChallenge({
      purpose: 'LOGIN',
      email: safeUser.email,
      firstName: safeUser.firstName,
      userId: safeUser.id,
      invalidateWhere: {
        userId: safeUser.id,
        purpose: 'LOGIN',
        consumedAt: null,
      },
    });
  }

  async registerWithGoogle(code, redirectUri) {
    const profile = await this.fetchGoogleProfile(code, redirectUri);
    const existingUser = await prisma.user.findUnique({
      where: { email: profile.email },
      select: {
        ...publicUserSelect,
        passwordHash: true,
      },
    });

    if (existingUser?.isEmailVerified) {
      throw createHttpError(409, 'An account with this Google email already exists. Please sign in instead.');
    }

    if (existingUser && !existingUser.isActive) {
      throw createHttpError(403, 'This account has been disabled.');
    }

    const now = new Date();
    const firstName = profile.given_name || profile.name || existingUser?.firstName || 'Google';
    const lastName = profile.family_name || existingUser?.lastName || 'User';
    const passwordHash = existingUser?.passwordHash || await hashPassword(generateRefreshToken());

    const user = await prisma.$transaction(async (tx) => {
      const savedUser = existingUser
        ? await tx.user.update({
          where: { id: existingUser.id },
          data: {
            firstName,
            lastName,
            passwordHash,
            isEmailVerified: true,
            emailVerifiedAt: existingUser.emailVerifiedAt || now,
          },
          select: publicUserSelect,
        })
        : await tx.user.create({
          data: {
            email: profile.email,
            firstName,
            lastName,
            passwordHash,
            isEmailVerified: true,
            emailVerifiedAt: now,
          },
          select: publicUserSelect,
        });

      await tx.authChallenge.updateMany({
        where: {
          email: profile.email,
          consumedAt: null,
        },
        data: {
          consumedAt: now,
        },
      });

      return savedUser;
    });

    await emailService.sendGoogleRegistrationEmail({
      email: user.email,
      firstName: user.firstName,
    });

    return {
      email: user.email,
      maskedEmail: maskEmail(user.email),
      requiresLogin: true,
    };
  }

  async loginWithGoogle(code, redirectUri, metadata) {
    const profile = await this.fetchGoogleProfile(code, redirectUri);
    const existingUser = await prisma.user.findUnique({
      where: { email: profile.email },
      select: publicUserSelect,
    });

    if (!existingUser) {
      throw createHttpError(404, 'No account was found for this Google email. Please register first.');
    }

    if (!existingUser.isActive) {
      throw createHttpError(403, 'This account has been disabled.');
    }

    const user = existingUser.isEmailVerified
      ? existingUser
      : await prisma.user.update({
        where: { id: existingUser.id },
        data: {
          isEmailVerified: true,
          emailVerifiedAt: existingUser.emailVerifiedAt || new Date(),
        },
        select: publicUserSelect,
      });

    return this.createSession(prisma, user, metadata);
  }

  async verifyChallenge(challengeId, code, metadata) {
    const challenge = await prisma.authChallenge.findUnique({
      where: { id: challengeId },
      include: {
        user: {
          select: challengeUserSelect,
        },
      },
    });

    if (!challenge) {
      throw createHttpError(404, 'Verification request not found.');
    }

    if (challenge.consumedAt) {
      throw createHttpError(400, 'This verification code has already been used. Request a new code.');
    }

    if (challenge.user && !challenge.user.isActive) {
      throw createHttpError(403, 'This account has been disabled.');
    }

    if (challenge.expiresAt.getTime() < Date.now()) {
      throw createHttpError(400, 'This verification code has expired. Request a new code.');
    }

    if (challenge.attempts >= env.verificationMaxAttempts) {
      throw createHttpError(429, 'Too many incorrect verification attempts. Request a new code.');
    }

    if (hashVerificationCode(code) !== challenge.codeHash) {
      const nextAttempts = challenge.attempts + 1;

      await prisma.authChallenge.update({
        where: { id: challenge.id },
        data: {
          attempts: nextAttempts,
          ...(nextAttempts >= env.verificationMaxAttempts ? { consumedAt: new Date() } : {}),
        },
      });

      throw createHttpError(
        nextAttempts >= env.verificationMaxAttempts ? 429 : 400,
        nextAttempts >= env.verificationMaxAttempts
          ? 'Too many incorrect verification attempts. Request a new code.'
          : 'The verification code is incorrect.'
      );
    }

    if (challenge.purpose === 'REGISTER') {
      return this.completeRegistration(challenge);
    }

    return this.completeLoginVerification(challenge, metadata);
  }

  async resendChallenge(challengeId) {
    const challenge = await prisma.authChallenge.findUnique({
      where: { id: challengeId },
      include: {
        user: {
          select: {
            isActive: true,
            email: true,
            firstName: true,
          },
        },
      },
    });

    if (!challenge) {
      throw createHttpError(404, 'Verification request not found.');
    }

    if (challenge.consumedAt) {
      throw createHttpError(400, 'This verification request has already been completed. Start over to continue.');
    }

    if (challenge.user && !challenge.user.isActive) {
      throw createHttpError(403, 'This account has been disabled.');
    }

    const now = Date.now();
    const cooldownMs = env.verificationResendCooldownSeconds * 1000;
    const millisecondsUntilAllowed = challenge.lastSentAt.getTime() + cooldownMs - now;

    if (millisecondsUntilAllowed > 0) {
      const remainingSeconds = Math.ceil(millisecondsUntilAllowed / 1000);
      throw createHttpError(429, `Please wait ${remainingSeconds} seconds before requesting another code.`);
    }

    const code = generateVerificationCode();
    const issuedAt = new Date();
    const email = challenge.email || challenge.user?.email;

    if (!email) {
      throw createHttpError(400, 'This verification request is incomplete. Please start over.');
    }

    const updatedChallenge = await prisma.authChallenge.update({
      where: { id: challenge.id },
      data: {
        codeHash: hashVerificationCode(code),
        expiresAt: getChallengeExpiryDate(issuedAt),
        attempts: 0,
        lastSentAt: issuedAt,
      },
    });

    await emailService.sendAuthCodeEmail({
      email,
      firstName: challenge.firstName || challenge.user?.firstName,
      code,
      purpose: challenge.purpose,
      expiresInMinutes: env.verificationCodeTtlMinutes,
    });

    return this.buildChallengeResponse(updatedChallenge);
  }

  async completeRegistration(challenge) {
    const email = challenge.email || challenge.user?.email;
    const firstName = challenge.firstName || challenge.user?.firstName;
    const lastName = challenge.lastName || challenge.user?.lastName;
    const passwordHash = challenge.passwordHash || challenge.user?.passwordHash;

    if (!email || !firstName || !lastName || !passwordHash) {
      throw createHttpError(400, 'This registration request is incomplete. Please register again.');
    }

    return prisma.$transaction(async (tx) => {
      const consumedAt = new Date();

      await tx.authChallenge.update({
        where: { id: challenge.id },
        data: { consumedAt },
      });

      await tx.authChallenge.updateMany({
        where: {
          email,
          consumedAt: null,
          id: {
            not: challenge.id,
          },
        },
        data: { consumedAt },
      });

      const existingUser = await tx.user.findUnique({
        where: { email },
        select: {
          id: true,
          isActive: true,
          isEmailVerified: true,
          emailVerifiedAt: true,
        },
      });

      if (existingUser?.isEmailVerified) {
        throw createHttpError(409, 'This email address has already been verified. Please sign in instead.');
      }

      if (existingUser && !existingUser.isActive) {
        throw createHttpError(403, 'This account has been disabled.');
      }

      const user = existingUser
        ? await tx.user.update({
          where: { id: existingUser.id },
          data: {
            firstName,
            lastName,
            passwordHash,
            isEmailVerified: true,
            emailVerifiedAt: existingUser.emailVerifiedAt || consumedAt,
          },
          select: publicUserSelect,
        })
        : await tx.user.create({
          data: {
            email,
            firstName,
            lastName,
            passwordHash,
            isEmailVerified: true,
            emailVerifiedAt: consumedAt,
          },
          select: publicUserSelect,
        });

      return {
        purpose: 'REGISTER',
        requiresLogin: true,
        email: user.email,
        user,
      };
    });
  }

  async completeLoginVerification(challenge, metadata) {
    if (!challenge.userId || !challenge.user) {
      throw createHttpError(400, 'This login request is incomplete. Please sign in again.');
    }

    return prisma.$transaction(async (tx) => {
      const consumedAt = new Date();

      await tx.authChallenge.update({
        where: { id: challenge.id },
        data: { consumedAt },
      });

      await tx.authChallenge.updateMany({
        where: {
          userId: challenge.userId,
          consumedAt: null,
          id: {
            not: challenge.id,
          },
        },
        data: { consumedAt },
      });

      const user = await tx.user.findUnique({
        where: { id: challenge.userId },
        select: publicUserSelect,
      });

      if (!user) {
        throw createHttpError(404, 'User not found.');
      }

      const session = await this.createSession(tx, user, metadata);

      return {
        purpose: 'LOGIN',
        user: session.user,
        accessToken: session.accessToken,
        refreshToken: session.refreshToken,
      };
    });
  }

  async createSession(prismaClient, user, metadata) {
    const refreshToken = generateRefreshToken();
    const expiresAt = new Date(Date.now() + env.refreshTokenTtlDays * 24 * 60 * 60 * 1000);

    await prismaClient.refreshToken.create({
      data: {
        tokenHash: hashRefreshToken(refreshToken),
        userId: user.id,
        userAgent: metadata.userAgent,
        ipAddress: metadata.ipAddress,
        expiresAt,
      },
    });

    return {
      user,
      accessToken: generateAccessToken(user),
      refreshToken,
    };
  }

  async issueChallenge({
    purpose,
    email,
    firstName = null,
    lastName = null,
    passwordHash = null,
    userId = null,
    invalidateWhere,
  }) {
    const code = generateVerificationCode();
    const issuedAt = new Date();
    const challenge = await prisma.$transaction(async (tx) => {
      await tx.authChallenge.updateMany({
        where: invalidateWhere,
        data: {
          consumedAt: issuedAt,
        },
      });

      return tx.authChallenge.create({
        data: {
          userId,
          email,
          firstName,
          lastName,
          passwordHash,
          purpose,
          codeHash: hashVerificationCode(code),
          expiresAt: getChallengeExpiryDate(issuedAt),
          lastSentAt: issuedAt,
        },
      });
    });

    await emailService.sendAuthCodeEmail({
      email,
      firstName,
      code,
      purpose,
      expiresInMinutes: env.verificationCodeTtlMinutes,
    });

    return this.buildChallengeResponse(challenge);
  }

  buildChallengeResponse(challenge) {
    const email = challenge.email || challenge.user?.email;

    return {
      challengeId: challenge.id,
      email: email || '',
      maskedEmail: email ? maskEmail(email) : 'your email address',
      purpose: challenge.purpose,
      expiresAt: challenge.expiresAt,
      resendAvailableAt: new Date(
        challenge.lastSentAt.getTime() + env.verificationResendCooldownSeconds * 1000
      ),
    };
  }

  async refreshSession(rawRefreshToken, metadata) {
    if (!rawRefreshToken) {
      throw createHttpError(401, 'Refresh token is required.');
    }

    const tokenRecord = await prisma.refreshToken.findUnique({
      where: { tokenHash: hashRefreshToken(rawRefreshToken) },
      include: {
        user: {
          select: publicUserSelect,
        },
      },
    });

    if (!tokenRecord || tokenRecord.revokedAt) {
      throw createHttpError(401, 'Refresh token is invalid.');
    }

    if (tokenRecord.expiresAt.getTime() < Date.now()) {
      await prisma.refreshToken.update({
        where: { id: tokenRecord.id },
        data: { revokedAt: new Date() },
      });
      throw createHttpError(401, 'Refresh token has expired.');
    }

    if (!tokenRecord.user.isActive) {
      throw createHttpError(403, 'This account has been disabled.');
    }

    await prisma.refreshToken.update({
      where: { id: tokenRecord.id },
      data: { revokedAt: new Date() },
    });

    return this.createSession(prisma, tokenRecord.user, metadata);
  }

  async logout(rawRefreshToken) {
    if (!rawRefreshToken) {
      return;
    }

    await prisma.refreshToken.updateMany({
      where: {
        tokenHash: hashRefreshToken(rawRefreshToken),
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  }

  async getCurrentUser(userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: publicUserSelect,
    });

    if (!user) {
      throw createHttpError(404, 'User not found.');
    }

    if (!user.isActive) {
      throw createHttpError(403, 'This account has been disabled.');
    }

    return user;
  }

  ensureGoogleOAuthConfigured() {
    if (!env.googleClientId || !env.googleClientSecret) {
      throw createHttpError(
        503,
        'Google sign-in is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET first.'
      );
    }
  }

  async fetchGoogleProfile(code, redirectUri) {
    this.ensureGoogleOAuthConfigured();

    if (!code) {
      throw createHttpError(400, 'Google authorization code is required.');
    }

    if (!redirectUri) {
      throw createHttpError(400, 'Google redirect origin is required.');
    }

    let tokenPayload;

    try {
      const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          code,
          client_id: env.googleClientId,
          client_secret: env.googleClientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });

      tokenPayload = await tokenResponse.json();

      if (!tokenResponse.ok || !tokenPayload.access_token) {
        throw createHttpError(
          401,
          tokenPayload.error_description || tokenPayload.error || 'Google sign-in could not be completed.'
        );
      }
    } catch (error) {
      if (error.statusCode) {
        throw error;
      }

      throw createHttpError(502, 'Could not reach Google sign-in services. Please try again.');
    }

    try {
      const profileResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: {
          Authorization: `Bearer ${tokenPayload.access_token}`,
        },
      });
      const profile = await profileResponse.json();

      if (!profileResponse.ok) {
        throw createHttpError(401, profile.error_description || 'Could not fetch the Google account profile.');
      }

      if (!profile.email || profile.email_verified !== true) {
        throw createHttpError(400, 'The Google account must have a verified email address.');
      }

      return profile;
    } catch (error) {
      if (error.statusCode) {
        throw error;
      }

      throw createHttpError(502, 'Could not retrieve the Google account profile. Please try again.');
    }
  }
}

module.exports = new AuthService();
