'use strict';

const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function getEnv() {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret || jwtSecret.trim().length < 16) {
    throw new Error(
      'JWT_SECRET is missing or too short in backend/.env. Refusing to start without a valid secret.'
    );
  }

  return {
    port: Number(process.env.PORT) || 5000,
    nodeEnv: process.env.NODE_ENV || 'development',
    corsOrigins: (process.env.CORS_ORIGIN || 'http://127.0.0.1:4173,http://localhost:4173')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    jwtSecret,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
    useMysql: String(process.env.USE_MYSQL || 'false').toLowerCase() === 'true',
    db: {
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT) || 3306,
      database: process.env.DB_NAME || 'jimma_pc_verification',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || ''
    },
    demoOfficer: {
      id: process.env.DEMO_OFFICER_ID || 'OFF-001',
      fullName: process.env.DEMO_OFFICER_NAME || 'Security Officer',
      seedPassword: process.env.DEMO_OFFICER_PASSWORD || ''
    },
    demoAdmin: {
      id: process.env.DEMO_ADMIN_ID || 'ADM-001',
      fullName: process.env.DEMO_ADMIN_NAME || 'System Administrator',
      username: process.env.DEMO_ADMIN_USERNAME || 'admin',
      email: process.env.DEMO_ADMIN_EMAIL || 'admin@ju.edu.et',
      seedPassword: process.env.DEMO_ADMIN_PASSWORD || ''
    }
  };
}

module.exports = { getEnv };
