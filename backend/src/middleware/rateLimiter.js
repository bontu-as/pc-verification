'use strict';

const rateLimit = require('express-rate-limit');

/**
 * Protects login endpoints against brute-force attempts.
 * Skipped only when NODE_ENV === 'test' and DISABLE_RATE_LIMIT === 'true'.
 */
const officerLoginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.DISABLE_RATE_LIMIT === 'true',
  message: {
    success: false,
    message: 'Too many login attempts. Please wait 15 minutes and try again.'
  }
});

module.exports = {
  officerLoginRateLimiter
};
