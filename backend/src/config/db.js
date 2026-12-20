'use strict';

const mysql = require('mysql2/promise');
const { getEnv } = require('./env');

let pool = null;

/**
 * Returns a shared MySQL connection pool when USE_MYSQL=true.
 * In demo mode (USE_MYSQL=false), returns null and repositories use the
 * in-memory demo store while preserving identical async repository contracts.
 */
function getMysqlPool() {
  const env = getEnv();
  if (!env.useMysql) {
    return null;
  }

  if (!pool) {
    pool = mysql.createPool({
      host: env.db.host,
      port: env.db.port,
      database: env.db.database,
      user: env.db.user,
      password: env.db.password,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });
  }

  return pool;
}

async function checkDatabaseConnection() {
  const activePool = getMysqlPool();
  if (!activePool) {
    return { mode: 'demo-memory', connected: true };
  }

  const conn = await activePool.getConnection();
  try {
    await conn.ping();
    return { mode: 'mysql', connected: true };
  } finally {
    conn.release();
  }
}

module.exports = {
  getMysqlPool,
  checkDatabaseConnection
};
