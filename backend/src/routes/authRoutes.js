'use strict';

const express = require('express');
const authController = require('../controllers/authController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');
const { officerLoginRateLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

// Security Officer password-only login (Demo Mode)
router.post('/officer-login', officerLoginRateLimiter, authController.officerLogin);

// Officer-only session verification route
router.get(
  '/officer-session',
  authenticateToken,
  authorizeRoles('officer'),
  authController.getOfficerSession
);

module.exports = router;
