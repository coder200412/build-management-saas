const { createHttpError } = require('../utils/httpError');

const notFound = (req, res, next) => {
  next(createHttpError(404, `Route ${req.method} ${req.originalUrl} was not found.`));
};

module.exports = notFound;
