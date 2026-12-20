'use strict';

const jwt = require('jsonwebtoken');
const { getEnv } = require('../config/env');
const userRepository = require('../repositories/userRepository');

/**
 * Reads and verifies the Bearer JWT from the Authorization header,
 * confirms the referenced user account is still active, and attaches `req.user`.
 */
async function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authorization header with Bearer token is required.'
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token is missing.'
      });
    }

    const env = getEnv();
    let decoded;
    try {
      decoded = jwt.verify(token, env.jwtSecret);
    } catch (err) {
      if (err && err.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: 'Authentication token has expired.'
        });
      }
      return res.status(401).json({
        success: false,
        message: 'Invalid authentication token.'
      });
    }

    const account = await userRepository.findUserById(decoded.sub);
    if (!account) {
      return res.status(401).json({
        success: false,
        message: 'Authenticated account no longer exists.'
      });
    }

    if (!account.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Account is inactive.'
      });
    }

    req.user = {
      id: account.id,
      fullName: account.fullName,
      role: account.role
    };

    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Restricts route access to one or more authorized roles (e.g. 'officer', 'admin').
 */
function authorizeRoles(...allowedRoles) {
  return function roleGuard(req, res, next) {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: insufficient role permissions.'
      });
    }

    return next();
  };
}

module.exports = {
  authenticateToken,
  authorizeRoles
};
