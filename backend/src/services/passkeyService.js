const crypto = require('crypto');
const {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} = require('@simplewebauthn/server');
const prisma = require('../config/database');
const env = require('../config/env');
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

const passkeySummarySelect = {
  id: true,
  credentialId: true,
  deviceType: true,
  backedUp: true,
  transports: true,
  createdAt: true,
  lastUsedAt: true,
};

const getChallengeExpiryDate = () =>
  new Date(Date.now() + env.passkeyChallengeTtlMinutes * 60 * 1000);

const toWebAuthnUserIdBytes = (value) => Uint8Array.from(Buffer.from(value, 'base64url'));

const toStoredPublicKey = (value) => Buffer.from(value);

class PasskeyService {
  async getRegistrationOptions(userId) {
    const user = await this.ensureUser(userId);
    const passkeys = await prisma.passkey.findMany({
      where: { userId },
      select: {
        credentialId: true,
        transports: true,
      },
    });

    const options = await generateRegistrationOptions({
      rpName: env.webauthnRpName,
      rpID: env.webauthnRpId,
      userName: user.email,
      userDisplayName: `${user.firstName} ${user.lastName}`.trim(),
      userID: toWebAuthnUserIdBytes(user.webauthnUserId),
      attestationType: 'none',
      excludeCredentials: passkeys.map((passkey) => ({
        id: passkey.credentialId,
        transports: passkey.transports,
      })),
      authenticatorSelection: {
        residentKey: 'preferred',
        userVerification: 'required',
        authenticatorAttachment: 'platform',
      },
      preferredAuthenticatorType: 'localDevice',
    });

    await prisma.$transaction([
      prisma.webAuthnChallenge.deleteMany({
        where: {
          userId,
          purpose: 'REGISTRATION',
        },
      }),
      prisma.webAuthnChallenge.create({
        data: {
          userId,
          purpose: 'REGISTRATION',
          challenge: options.challenge,
          expiresAt: getChallengeExpiryDate(),
        },
      }),
    ]);

    return options;
  }

  async verifyRegistration(userId, response) {
    const user = await this.ensureUser(userId);
    let challengeRecord;

    const verification = await verifyRegistrationResponse({
      response,
      expectedChallenge: async (challenge) => {
        challengeRecord = await prisma.webAuthnChallenge.findFirst({
          where: {
            userId,
            purpose: 'REGISTRATION',
            challenge,
            expiresAt: {
              gt: new Date(),
            },
          },
        });

        return Boolean(challengeRecord);
      },
      expectedOrigin: env.webauthnOrigins,
      expectedRPID: env.webauthnRpId,
      requireUserVerification: true,
    });

    if (!verification.verified || !verification.registrationInfo) {
      throw createHttpError(400, 'Passkey registration could not be verified.');
    }

    const {
      registrationInfo: { aaguid, credential, credentialBackedUp, credentialDeviceType },
    } = verification;

    const passkey = await prisma.$transaction(async (tx) => {
      if (challengeRecord) {
        await tx.webAuthnChallenge.delete({
          where: { id: challengeRecord.id },
        });
      }

      await tx.passkey.upsert({
        where: { credentialId: credential.id },
        update: {
          publicKey: toStoredPublicKey(credential.publicKey),
          counter: credential.counter,
          deviceType: credentialDeviceType,
          backedUp: credentialBackedUp,
          transports: response.response.transports || [],
          aaguid,
        },
        create: {
          userId: user.id,
          credentialId: credential.id,
          publicKey: toStoredPublicKey(credential.publicKey),
          counter: credential.counter,
          deviceType: credentialDeviceType,
          backedUp: credentialBackedUp,
          transports: response.response.transports || [],
          aaguid,
        },
      });

      return tx.passkey.findUnique({
        where: { credentialId: credential.id },
        select: passkeySummarySelect,
      });
    });

    return passkey;
  }

  async getAuthenticationOptions() {
    const options = await generateAuthenticationOptions({
      rpID: env.webauthnRpId,
      userVerification: 'required',
    });

    await prisma.webAuthnChallenge.create({
      data: {
        purpose: 'AUTHENTICATION',
        challenge: options.challenge,
        expiresAt: getChallengeExpiryDate(),
      },
    });

    return options;
  }

  async verifyAuthentication(response, metadata) {
    const passkey = await prisma.passkey.findUnique({
      where: { credentialId: response.id },
      include: {
        user: {
          select: publicUserSelect,
        },
      },
    });

    if (!passkey) {
      throw createHttpError(404, 'No passkey is registered for this account.');
    }

    if (!passkey.user.isActive) {
      throw createHttpError(403, 'This account has been disabled.');
    }

    let challengeRecord;

    const verification = await verifyAuthenticationResponse({
      response,
      expectedChallenge: async (challenge) => {
        challengeRecord = await prisma.webAuthnChallenge.findFirst({
          where: {
            purpose: 'AUTHENTICATION',
            challenge,
            expiresAt: {
              gt: new Date(),
            },
          },
        });

        return Boolean(challengeRecord);
      },
      expectedOrigin: env.webauthnOrigins,
      expectedRPID: env.webauthnRpId,
      credential: {
        id: passkey.credentialId,
        publicKey: new Uint8Array(passkey.publicKey),
        counter: passkey.counter,
        transports: passkey.transports,
      },
      requireUserVerification: true,
    });

    if (!verification.verified) {
      throw createHttpError(401, 'Passkey authentication failed.');
    }

    return prisma.$transaction(async (tx) => {
      if (challengeRecord) {
        await tx.webAuthnChallenge.delete({
          where: { id: challengeRecord.id },
        });
      }

      await tx.passkey.update({
        where: { id: passkey.id },
        data: {
          counter: verification.authenticationInfo.newCounter,
          deviceType: verification.authenticationInfo.credentialDeviceType,
          backedUp: verification.authenticationInfo.credentialBackedUp,
          lastUsedAt: new Date(),
        },
      });

      return this.createSession(tx, passkey.user, metadata);
    });
  }

  async listPasskeys(userId) {
    await this.ensureUser(userId);

    return prisma.passkey.findMany({
      where: { userId },
      select: passkeySummarySelect,
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async deletePasskey(userId, passkeyId) {
    await this.ensureUser(userId);

    const passkey = await prisma.passkey.findFirst({
      where: {
        id: passkeyId,
        userId,
      },
      select: {
        id: true,
      },
    });

    if (!passkey) {
      throw createHttpError(404, 'Passkey not found.');
    }

    await prisma.passkey.delete({
      where: { id: passkey.id },
    });
  }

  async ensureUser(userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        ...publicUserSelect,
        webauthnUserId: true,
      },
    });

    if (!user) {
      throw createHttpError(404, 'User not found.');
    }

    if (!user.isActive) {
      throw createHttpError(403, 'This account has been disabled.');
    }

    if (user.webauthnUserId) {
      return user;
    }

    return prisma.user.update({
      where: { id: user.id },
      data: {
        webauthnUserId: crypto.randomBytes(32).toString('base64url'),
      },
      select: {
        ...publicUserSelect,
        webauthnUserId: true,
      },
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
}

module.exports = new PasskeyService();
