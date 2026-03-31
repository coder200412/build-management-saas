const crypto = require('crypto');
const env = require('../config/env');

const generateVerificationCode = () => crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');

const hashVerificationCode = (code) =>
  crypto
    .createHash('sha256')
    .update(`${code}:${env.jwtAccessSecret}:${env.jwtRefreshSecret}`)
    .digest('hex');

const getChallengeExpiryDate = (issuedAt = new Date()) =>
  new Date(issuedAt.getTime() + env.verificationCodeTtlMinutes * 60 * 1000);

const maskEmail = (email) => {
  const [localPart = '', domain = ''] = email.split('@');

  if (!localPart || !domain) {
    return email;
  }

  const localStart = localPart.slice(0, 2);
  const localEnd = localPart.length > 3 ? localPart.slice(-1) : '';
  const hiddenLocal = `${localStart}${'*'.repeat(Math.max(localPart.length - localStart.length - localEnd.length, 1))}${localEnd}`;
  const [domainName = '', ...domainSuffixParts] = domain.split('.');
  const suffix = domainSuffixParts.length > 0 ? `.${domainSuffixParts.join('.')}` : '';
  const visibleDomain = domainName.length > 2 ? `${domainName.slice(0, 2)}***${domainName.slice(-1)}` : `${domainName[0] || '*'}*`;

  return `${hiddenLocal}@${visibleDomain}${suffix}`;
};

module.exports = {
  generateVerificationCode,
  hashVerificationCode,
  getChallengeExpiryDate,
  maskEmail,
};
