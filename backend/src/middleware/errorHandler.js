'use strict';

/**
 * Centralized JSON error handler.
 * Never logs request bodies/passwords and never leaks stack traces in production.
 */
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON request body.'
    });
  }

  const statusCode = err && err.statusCode ? err.statusCode : 500;
  const message =
    statusCode >= 500 && process.env.NODE_ENV === 'production'
      ? 'Internal server error.'
      : (err && err.message) || 'Internal server error.';

  if (statusCode >= 500) {
    console.error('[Backend Error]', req.method, req.originalUrl, err.message);
  }

  return res.status(statusCode).json({
    success: false,
    message
  });
}

module.exports = { errorHandler };
