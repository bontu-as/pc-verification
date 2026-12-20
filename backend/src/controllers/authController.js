'use strict';

const authService = require('../services/authService');

/**
 * POST /api/auth/officer-login
 * Authenticates a security officer with password-only demo credentials.
 * Never logs the submitted password.
 */
async function officerLogin(req, res, next) {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const result = await authService.loginOfficer({
      password: body.password
    });

    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/auth/officer-session
 * Protected officer-only endpoint for verifying active JWT and officer role.
 */
function getOfficerSession(req, res) {
  return res.status(200).json({
    success: true,
    user: req.user
  });
}

module.exports = {
  officerLogin,
  getOfficerSession
};
