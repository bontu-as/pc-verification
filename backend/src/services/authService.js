'use strict';

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getEnv } = require('../config/env');
const userRepository = require('../repositories/userRepository');

class AuthError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.name = 'AuthError';
    this.statusCode = statusCode;
  }
}

/**
 * Authenticates a Security Officer.
 *
 * Simplified Demo Mode:
 *   Authenticates using password only against the predefined officer account.
 *   Note: Password-only authentication is a simplified demo decision and does
 *   not provide individual accountability or multi-factor guarantees.
 *
 * Future Extensibility:
 *   Accepts an optional `identifier` (username or email) so multi-officer and
 *   admin credential checks can be enabled later without changing this contract.
 */
async function loginOfficer({ password, identifier } = {}) {
  if (typeof password !== 'string' || password.trim().length === 0) {
    throw new AuthError('Password is required.', 400);
  }

  const officer = identifier
    ? await userRepository.findUserByIdentifier(identifier)
    : await userRepository.findDemoOfficerAccount();

  if (!officer) {
    throw new AuthError('Invalid officer credentials.', 401);
  }

  const isPasswordValid = await bcrypt.compare(password, officer.passwordHash);
  if (!isPasswordValid) {
    throw new AuthError('Invalid officer password.', 401);
  }

  if (!officer.isActive) {
    throw new AuthError('Officer account is inactive. Contact system administration.', 403);
  }

  if (officer.role !== 'officer') {
    throw new AuthError('Access denied. Officer role is required.', 403);
  }

  const env = getEnv();
  const token = jwt.sign(
    {
      sub: officer.id,
      fullName: officer.fullName,
      role: officer.role
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );

  return {
    success: true,
    message: 'Login successful',
    token,
    user: {
      id: officer.id,
      fullName: officer.fullName,
      role: officer.role
    }
  };
}

module.exports = {
  loginOfficer,
  AuthError
};
