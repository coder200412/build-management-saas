const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');

const generateAccessToken = (user) =>
  jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
    },
    env.jwtAccessSecret,
    {
      expiresIn: env.accessTokenTtl,
    }
  );

const generateRefreshToken = () => crypto.randomBytes(48).toString('hex');

const hashRefreshToken = (token) =>
  crypto.createHash('sha256').update(`${token}:${env.jwtRefreshSecret}`).digest('hex');

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  hashRefreshToken,
};
