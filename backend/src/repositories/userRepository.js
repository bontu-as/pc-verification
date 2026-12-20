'use strict';

const bcrypt = require('bcryptjs');
const { getMysqlPool } = require('../config/db');
const { getEnv } = require('../config/env');

const BCRYPT_SALT_ROUNDS = 10;

/**
 * In-memory demo store mirroring the `users` table in database/schema.sql.
 * Replaced seamlessly when USE_MYSQL=true in backend/.env.
 */
const demoUsersStore = new Map();

function mapRowToUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    fullName: row.full_name,
    username: row.username || null,
    email: row.email || null,
    passwordHash: row.password_hash,
    role: row.role,
    isActive: Boolean(row.is_active)
  };
}

/**
 * Initializes the single predefined demo officer account with a bcrypt hash.
 * Never stores a plain-text password.
 */
async function seedDemoOfficer() {
  const env = getEnv();
  const pool = getMysqlPool();

  if (pool) {
    const [existing] = await pool.execute(
      'SELECT id, full_name, username, email, password_hash, role, is_active FROM users WHERE id = ? LIMIT 1',
      [env.demoOfficer.id]
    );
    if (existing.length > 0) {
      return mapRowToUser(existing[0]);
    }

    if (!env.demoOfficer.seedPassword) {
      throw new Error('DEMO_OFFICER_PASSWORD is required in backend/.env to seed the initial officer account.');
    }

    const passwordHash = await bcrypt.hash(env.demoOfficer.seedPassword, BCRYPT_SALT_ROUNDS);
    await pool.execute(
      'INSERT INTO users (id, full_name, username, email, password_hash, role, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [env.demoOfficer.id, env.demoOfficer.fullName, null, null, passwordHash, 'officer', 1]
    );

    return {
      id: env.demoOfficer.id,
      fullName: env.demoOfficer.fullName,
      username: null,
      email: null,
      passwordHash,
      role: 'officer',
      isActive: true
    };
  }

  // Demo in-memory store mode (until MySQL is connected)
  if (!demoUsersStore.has(env.demoOfficer.id)) {
    if (!env.demoOfficer.seedPassword) {
      throw new Error('DEMO_OFFICER_PASSWORD is required in backend/.env to seed the demo officer account.');
    }
    const passwordHash = await bcrypt.hash(env.demoOfficer.seedPassword, BCRYPT_SALT_ROUNDS);
    demoUsersStore.set(env.demoOfficer.id, {
      id: env.demoOfficer.id,
      fullName: env.demoOfficer.fullName,
      username: null,
      email: null,
      passwordHash,
      role: 'officer',
      isActive: true
    });
  }

  return demoUsersStore.get(env.demoOfficer.id);
}

/**
 * Finds the predefined officer account for simplified password-only demo login.
 */
async function findDemoOfficerAccount() {
  const env = getEnv();
  const pool = getMysqlPool();

  if (pool) {
    const [rows] = await pool.execute(
      'SELECT id, full_name, username, email, password_hash, role, is_active FROM users WHERE id = ? AND role = ? LIMIT 1',
      [env.demoOfficer.id, 'officer']
    );
    return mapRowToUser(rows[0]);
  }

  return demoUsersStore.get(env.demoOfficer.id) || null;
}

/**
 * Future-ready lookup when username or email is added as an identity factor.
 */
async function findUserByIdentifier(identifier) {
  const normalized = String(identifier || '').trim().toLowerCase();
  if (!normalized) return null;

  const pool = getMysqlPool();
  if (pool) {
    const [rows] = await pool.execute(
      'SELECT id, full_name, username, email, password_hash, role, is_active FROM users WHERE LOWER(username) = ? OR LOWER(email) = ? LIMIT 1',
      [normalized, normalized]
    );
    return mapRowToUser(rows[0]);
  }

  for (const user of demoUsersStore.values()) {
    if (
      (user.username && user.username.toLowerCase() === normalized) ||
      (user.email && user.email.toLowerCase() === normalized)
    ) {
      return user;
    }
  }
  return null;
}

async function findUserById(id) {
  const pool = getMysqlPool();
  if (pool) {
    const [rows] = await pool.execute(
      'SELECT id, full_name, username, email, password_hash, role, is_active FROM users WHERE id = ? LIMIT 1',
      [id]
    );
    return mapRowToUser(rows[0]);
  }

  return demoUsersStore.get(id) || null;
}

module.exports = {
  seedDemoOfficer,
  findDemoOfficerAccount,
  findUserByIdentifier,
  findUserById,
  // Exported for automated test isolation in demo store mode
  _demoUsersStore: demoUsersStore
};
