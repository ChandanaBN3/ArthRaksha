import { spawn } from 'node:child_process';

console.log('--- TESTING ARTHRAKSHA AUTHENTICATION SUITE ---');

const serverProcess = spawn('node', ['server/server.js'], {
  env: { ...process.env, PORT: '3003' },
  stdio: 'pipe'
});

let serverLogs = '';
serverProcess.stdout.on('data', d => { serverLogs += d.toString(); });
serverProcess.stderr.on('data', d => { serverLogs += d.toString(); });

async function wait(ms) {
  return new Promise(res => setTimeout(res, ms));
}

async function run() {
  await wait(1800);
  const BASE = 'http://localhost:3003/api/auth';
  let cookie = '';

  try {
    // 1. GET /me without session -> should return 200 with authenticated: false, user: null
    console.log('\n[1/8] Testing GET /api/auth/me without authentication...');
    const unauthRes = await fetch(`${BASE}/me`);
    console.log('Status:', unauthRes.status);
    if (unauthRes.status !== 200) throw new Error(`Expected 200, got ${unauthRes.status}`);
    const unauthData = await unauthRes.json();
    if (!unauthData.success || unauthData.authenticated !== false || unauthData.user !== null) {
      throw new Error(`Expected { success: true, authenticated: false, user: null }, got ${JSON.stringify(unauthData)}`);
    }
    console.log('✓ Unauthenticated response:', unauthData);

    // 2. POST /register with invalid input (mismatch password)
    console.log('\n[2/8] Testing POST /api/auth/register validation...');
    const invalidReg = await fetch(`${BASE}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName: 'Test', email: 'test@example.com', password: 'Pass1234', confirmPassword: 'Pass' })
    });
    if (invalidReg.status !== 400) throw new Error(`Expected 400 for password mismatch, got ${invalidReg.status}`);
    console.log('✓ Password mismatch caught with 400');

    // Weak password rejection
    const weakReg = await fetch(`${BASE}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName: 'Test', email: 'test_weak@example.com', password: 'short', confirmPassword: 'short' })
    });
    if (weakReg.status !== 400) throw new Error(`Expected 400 for weak password, got ${weakReg.status}`);
    console.log('✓ Weak password rejected with 400');

    // 3. POST /register with valid input
    const testEmail = `user_${Date.now()}@test.com`;
    console.log(`\n[3/8] Testing POST /api/auth/register for new user: ${testEmail}...`);
    const regRes = await fetch(`${BASE}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Test Citizen',
        email: testEmail,
        password: 'Password123!',
        confirmPassword: 'Password123!'
      })
    });
    if (regRes.status !== 201 && regRes.status !== 200) {
      const errText = await regRes.text();
      throw new Error(`Register failed (${regRes.status}): ${errText}`);
    }
    const regCookie = regRes.headers.get('set-cookie');
    console.log('✓ Registration successful, cookie set:', !!regCookie);
    cookie = regCookie ? regCookie.split(';')[0] : '';

    // Duplicate email registration should return 409
    console.log('\n[4/8] Testing duplicate registration conflict...');
    const dupReg = await fetch(`${BASE}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Test Citizen 2',
        email: testEmail,
        password: 'Password123!',
        confirmPassword: 'Password123!'
      })
    });
    if (dupReg.status !== 409) throw new Error(`Expected 409 for duplicate email, got ${dupReg.status}`);
    console.log('✓ Duplicate registration rejected with 409 Conflict');

    // 5. GET /me with session cookie
    console.log('\n[5/8] Testing GET /api/auth/me with session cookie...');
    const meRes = await fetch(`${BASE}/me`, {
      headers: { Cookie: cookie }
    });
    if (meRes.status !== 200) throw new Error(`Expected 200, got ${meRes.status}`);
    const meData = await meRes.json();
    console.log('✓ Current user profile:', meData.user.full_name, meData.user.email);
    if (meData.user.password_hash) throw new Error('SECURITY VIOLATION: password_hash exposed in /me response!');
    if (meData.user.email !== testEmail) throw new Error(`Email mismatch in /me: expected ${testEmail}, got ${meData.user.email}`);

    // 6. POST /logout
    console.log('\n[6/8] Testing POST /api/auth/logout...');
    const logoutRes = await fetch(`${BASE}/logout`, {
      method: 'POST',
      headers: { Cookie: cookie }
    });
    if (logoutRes.status !== 200) throw new Error(`Expected 200, got ${logoutRes.status}`);
    console.log('✓ Logout successful');

    // Verify session invalidated after logout
    const meAfterLogout = await fetch(`${BASE}/me`, {
      headers: { Cookie: cookie }
    });

    if (meAfterLogout.status !== 200) {
      throw new Error(`Expected 200 after logout, got ${meAfterLogout.status}`);
    }

    const afterLogoutData = await meAfterLogout.json();

    if (
      afterLogoutData.authenticated !== false ||
      afterLogoutData.user !== null
    ) {
      throw new Error(
        `Session was not invalidated properly: ${JSON.stringify(afterLogoutData)}`
      );
    }

    console.log('✓ Session verified invalidated after logout');

    // 7. Invalid login credentials
    console.log('\n[7/8] Testing invalid login credentials rejection...');
    const badLoginRes = await fetch(`${BASE}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: 'WrongPassword123!' })
    });
    if (badLoginRes.status !== 401) throw new Error(`Expected 401 for bad password, got ${badLoginRes.status}`);
    console.log('✓ Invalid credentials rejected with 401');

    // 8. POST /login with demo user
    console.log('\n[8/8] Testing POST /api/auth/login with demo user (demo@arthraksha.com)...');
    const loginRes = await fetch(`${BASE}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'demo@arthraksha.com', password: 'Demo@1234' })
    });
    if (loginRes.status !== 200) {
      const errText = await loginRes.text();
      throw new Error(`Login failed (${loginRes.status}): ${errText}`);
    }
    const loginData = await loginRes.json();
    console.log('✓ Logged in as:', loginData.user.full_name, loginData.user.email);
    if (loginData.user.password_hash) throw new Error('SECURITY VIOLATION: password_hash exposed in login response!');

    console.log('\n========================================');
    console.log(' ALL AUTHENTICATION TESTS PASSED!       ');
    console.log('========================================\n');
  } catch (err) {
    console.error('Auth test failed:', err.message);
    console.error('Server logs:', serverLogs);
    process.exitCode = 1;
  } finally {
    serverProcess.kill();
  }
}

run();
