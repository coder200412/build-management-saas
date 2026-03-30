const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 12;

const hashPassword = (value) => bcrypt.hash(value, SALT_ROUNDS);

const comparePassword = (value, hash) => bcrypt.compare(value, hash);

module.exports = {
  hashPassword,
  comparePassword,
};
