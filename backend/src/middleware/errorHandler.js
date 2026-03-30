const logger = require('../config/logger');

const errorHandler = (error, req, res, next) => {
  logger.error(error.message, {
    stack: error.stack,
    method: req.method,
    path: req.originalUrl,
    ip: req.ip,
  });

  if (error.code === 'P2002') {
    res.status(409).json({
      success: false,
      message: 'A record with that value already exists.',
    });
    return;
  }

  if (error.code === 'P2025') {
    res.status(404).json({
      success: false,
      message: 'The requested resource could not be found.',
    });
    return;
  }

  const statusCode = error.statusCode || 500;

  res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 && process.env.NODE_ENV === 'production'
      ? 'Something went wrong on the server.'
      : error.message,
    ...(error.details ? { errors: error.details } : {}),
  });
};

module.exports = errorHandler;
