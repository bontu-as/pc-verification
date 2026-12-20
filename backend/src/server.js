'use strict';

const { getEnv } = require('./config/env');
const { checkDatabaseConnection } = require('./config/db');
const { seedDemoOfficer } = require('./repositories/userRepository');
const { createApp } = require('./app');

async function startServer() {
  const env = getEnv();
  const dbStatus = await checkDatabaseConnection();
  await seedDemoOfficer();

  const app = createApp();
  app.listen(env.port, () => {
    console.log(
      `[DPVS Backend] Listening on http://127.0.0.1:${env.port} (db mode: ${dbStatus.mode})`
    );
  });
}

startServer().catch((err) => {
  console.error('[DPVS Backend] Startup failed:', err.message);
  process.exit(1);
});
