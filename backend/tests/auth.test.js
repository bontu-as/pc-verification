'use strict';

process.env.NODE_ENV = 'test';
process.env.DISABLE_RATE_LIMIT = 'true';

const assert = require('assert');
const http = require('http');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const { getEnv } = require('../src/config/env');
const { createApp } = require('../src/app');
const userRepository = require('../src/repositories/userRepository');

async function runTests() {
  const env = getEnv();
  await userRepository.seedDemoOfficer();

  // Seed an admin account in the demo store solely to verify officer-only role guard
  const adminHash = await bcrypt.hash('admin-test-only', 10);
  userRepository._demoUsersStore.set('ADM-TEST-1', {
    id: 'ADM-TEST-1',
    fullName: 'Test Admin',
    username: 'admin.test',
    email: null,
    passwordHash: adminHash,
    role: 'admin',
    isActive: true
  });

  const app = createApp();
  const server = http.createServer(app);

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Empty password -> 400
    let res = await fetch(`${baseUrl}/api/auth/officer-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: '   ' })
    });
    let body = await res.json();
    assert.strictEqual(res.status, 400);
    assert.strictEqual(body.success, false);

    res = await fetch(`${baseUrl}/api/auth/officer-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    body = await res.json();
    assert.strictEqual(res.status, 400);
    assert.strictEqual(body.success, false);
    console.log('PASS 1: Empty / missing password rejected with 400');

    // 2. Incorrect password -> 401
    res = await fetch(`${baseUrl}/api/auth/officer-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'wrong-password-123' })
    });
    body = await res.json();
    assert.strictEqual(res.status, 401);
    assert.strictEqual(body.success, false);
    assert.strictEqual(body.token, undefined);
    console.log('PASS 2: Incorrect password rejected with 401');

    // 3. Correct officer password -> 200 + JWT + user (no passwordHash)
    res = await fetch(`${baseUrl}/api/auth/officer-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: env.demoOfficer.seedPassword })
    });
    body = await res.json();
    assert.strictEqual(res.status, 200);
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.message, 'Login successful');
    assert.ok(body.token && typeof body.token === 'string');
    assert.deepStrictEqual(body.user, {
      id: env.demoOfficer.id,
      fullName: env.demoOfficer.fullName,
      role: 'officer'
    });
    assert.strictEqual(body.user.passwordHash, undefined);
    const validOfficerToken = body.token;
    console.log('PASS 3: Correct officer password returns JWT and sanitized user');

    // 4. Access to officer-only route with valid officer JWT -> 200
    res = await fetch(`${baseUrl}/api/auth/officer-session`, {
      headers: { Authorization: `Bearer ${validOfficerToken}` }
    });
    body = await res.json();
    assert.strictEqual(res.status, 200);
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.user.role, 'officer');
    console.log('PASS 4: Valid officer JWT accesses officer-only route');

    // 5. Invalid JWT & missing header -> 401
    res = await fetch(`${baseUrl}/api/auth/officer-session`);
    assert.strictEqual(res.status, 401);

    res = await fetch(`${baseUrl}/api/auth/officer-session`, {
      headers: { Authorization: 'Bearer invalid.jwt.token' }
    });
    body = await res.json();
    assert.strictEqual(res.status, 401);
    assert.strictEqual(body.success, false);
    console.log('PASS 5: Missing and invalid JWT rejected with 401');

    // 6. Expired JWT -> 401
    const expiredToken = jwt.sign(
      { sub: env.demoOfficer.id, fullName: env.demoOfficer.fullName, role: 'officer' },
      env.jwtSecret,
      { expiresIn: -10 }
    );
    res = await fetch(`${baseUrl}/api/auth/officer-session`, {
      headers: { Authorization: `Bearer ${expiredToken}` }
    });
    body = await res.json();
    assert.strictEqual(res.status, 401);
    assert.match(body.message, /expired/i);
    console.log('PASS 6: Expired JWT rejected with 401');

    // 7. Non-officer role (admin JWT) on officer-only route -> 403
    const adminToken = jwt.sign(
      { sub: 'ADM-TEST-1', fullName: 'Test Admin', role: 'admin' },
      env.jwtSecret,
      { expiresIn: '1h' }
    );
    res = await fetch(`${baseUrl}/api/auth/officer-session`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    body = await res.json();
    assert.strictEqual(res.status, 403);
    assert.strictEqual(body.success, false);
    console.log('PASS 7: Non-officer role rejected from officer-only route with 403');

    // 8. Inactive officer account -> 403 on login and on existing token
    const demoOfficerRecord = userRepository._demoUsersStore.get(env.demoOfficer.id);
    demoOfficerRecord.isActive = false;

    res = await fetch(`${baseUrl}/api/auth/officer-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: env.demoOfficer.seedPassword })
    });
    body = await res.json();
    assert.strictEqual(res.status, 403);
    assert.match(body.message, /inactive/i);

    res = await fetch(`${baseUrl}/api/auth/officer-session`, {
      headers: { Authorization: `Bearer ${validOfficerToken}` }
    });
    body = await res.json();
    assert.strictEqual(res.status, 403);
    assert.match(body.message, /inactive/i);

    demoOfficerRecord.isActive = true;
    console.log('PASS 8: Inactive officer account rejected with 403');

    console.log('\nALL BACKEND AUTH TESTS PASSED');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

runTests().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
