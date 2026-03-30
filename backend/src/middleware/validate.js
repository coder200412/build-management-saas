const { validationResult } = require('express-validator');
const { createHttpError } = require('../utils/httpError');

const validate = (req, res, next) => {
  const result = validationResult(req);

  if (result.isEmpty()) {
    next();
    return;
  }

  next(
    createHttpError(
      422,
      'Validation failed.',
      result.array().map((issue) => ({
        field: issue.path,
        message: issue.msg,
      }))
    )
  );
};

module.exports = validate;
