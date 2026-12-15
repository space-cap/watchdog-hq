import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import bcrypt from 'bcryptjs';
import pkg from 'pg';

const { Pool } = pkg;

const TEST_PORT = 3099;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;
const TEST_PORTAL_KEY = 'ops-verify-key-9f4k2m8x7p3q';
const TEST_PIN = 'verify-strong-pin-2026';
const TEST_ADMIN_EMAIL = 'ops_test_admin@example.com';
const TEST_USER_EMAIL = 'ops_test_user@example.com';
const TEST_PASSWORD = 'VerifyPass123!';

class CookieJar {
  constructor() {
    this.cookies = new Map();
  }

  capture(res) {
    const setCookies =
      typeof res.headers.getSetCookie === 'function'
        ? res.headers.getSetCookie()
        : [];
    for (const raw of setCookies) {
      const first = raw.split(';')[0];
      const eq = first.indexOf('=');
      if (eq === -1) continue;
      const name = first.slice(0, eq).trim();
      const val = first.slice(eq + 1).trim();
      if (!val || raw.toLowerCase().includes('max-age=0')) {
        this.cookies.delete(name);
      } else {
        this.cookies.set(name, val);
      }
    }
    return setCookies;
  }

  header() {
    if (this.cookies.size === 0) return '';
    return Array.from(this.cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
  }
}

async function fetchWithJar(jar, path, options = {}) {
  const headers = new Headers(options.headers || {});
  const cookieHeader = jar.header();
  if (cookieHeader) headers.set('cookie', cookieHeader);

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
    redirect: 'manual',
  });
  const setCookies = jar.capture(res);
  return { res, setCookies };
}

async function loginAs(email, password) {
  const jar = new CookieJar();
  const { res: csrfRes } = await fetchWithJar(jar, '/api/auth/csrf');
  assert.equal(csrfRes.status, 200, 'CSRF endpoint should return 200');
  const { csrfToken } = await csrfRes.json();

  const body = new URLSearchParams({
    email,
    password,
    csrfToken,
    callbackUrl: `${BASE_URL}/`,
    json: 'true',
  });

  const { res: loginRes } = await fetchWithJar(jar, '/api/auth/callback/credentials', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  assert.equal(loginRes.status, 200, `Login for ${email} should return 200`);
  return jar;
}

async function waitForServer(timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${BASE_URL}/robots.txt`);
      if (res.status === 200) return;
    } catch {
      // keep waiting
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error('Timed out waiting for Next.js test server');
}

async function main() {
  const isSslDisabled = (process.env.DATABASE_URL || '').includes('sslmode=disable');
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: isSslDisabled ? false : { rejectUnauthorized: false },
  });

  let serverProc = null;
  let testAdminId = null;
  let testUserId = null;

  try {
    // 1. Seed temporary admin and regular user in PostgreSQL
    const hash = await bcrypt.hash(TEST_PASSWORD, 10);

    const adminRes = await pool.query(
      `INSERT INTO users (email, name, password_hash, role)
       VALUES ($1, 'Ops Test Admin', $2, 'admin')
       ON CONFLICT (email) DO UPDATE SET role = 'admin', password_hash = EXCLUDED.password_hash
       RETURNING id`,
      [TEST_ADMIN_EMAIL, hash]
    );
    testAdminId = adminRes.rows[0].id;

    const userRes = await pool.query(
      `INSERT INTO users (email, name, password_hash, role)
       VALUES ($1, 'Ops Test User', $2, 'user')
       ON CONFLICT (email) DO UPDATE SET role = 'user', password_hash = EXCLUDED.password_hash
       RETURNING id`,
      [TEST_USER_EMAIL, hash]
    );
    testUserId = userRes.rows[0].id;

    await pool.query(
      `INSERT INTO subscriptions (user_id, plan_tier, status)
       VALUES ($1, 'Free', 'active')
       ON CONFLICT (user_id) DO UPDATE SET plan_tier = 'Free', status = 'active'`,
      [testUserId]
    );

    // 2. Start production Next.js server with isolated test ops env vars
    const nextBin = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    serverProc = spawn(nextBin, ['next', 'start', '-p', String(TEST_PORT), '-H', '127.0.0.1'], {
      env: {
        ...process.env,
        NODE_ENV: 'production',
        NEXTAUTH_URL: BASE_URL,
        ADMIN_PORTAL_KEY: TEST_PORTAL_KEY,
        ADMIN_EMAILS: TEST_ADMIN_EMAIL,
        ADMIN_PIN: TEST_PIN,
      },
      shell: process.platform === 'win32',
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    await waitForServer();
    console.log('[Verify] Test server ready on', BASE_URL);

    // Case 1: Predictable / wrong paths return 404
    for (const badPath of ['/admin', '/ops/admin', '/ops/wrong-portal-key']) {
      const res = await fetch(`${BASE_URL}${badPath}`);
      assert.equal(res.status, 404, `${badPath} must return 404`);
    }
    console.log('PASS Case 1: /admin and invalid /ops/* paths return 404');

    // Case 2: Unauthenticated request to exact portalKey returns 404
    const unauthPage = await fetch(`${BASE_URL}/ops/${TEST_PORTAL_KEY}`);
    assert.equal(unauthPage.status, 404, 'Unauthenticated exact portal URL must return 404');
    const unauthApi = await fetch(`${BASE_URL}/api/ops/overview`);
    assert.equal(unauthApi.status, 404, 'Unauthenticated /api/ops/overview must return 404');
    console.log('PASS Case 2: Unauthenticated access to exact portal and API returns 404');

    // Case 3: robots.txt blocks /ops/
    const robotsText = await (await fetch(`${BASE_URL}/robots.txt`)).text();
    assert.match(robotsText, /Disallow:\s*\/ops\//i, 'robots.txt must disallow /ops/');
    console.log('PASS Case 3: robots.txt disallows /ops/');

    // Case 4: Logged-in regular user (role='user') gets 404 on portal & API
    const regularJar = await loginAs(TEST_USER_EMAIL, TEST_PASSWORD);
    const { res: userPortalRes } = await fetchWithJar(regularJar, `/ops/${TEST_PORTAL_KEY}`);
    assert.equal(userPortalRes.status, 404, 'Regular user must receive 404 on ops portal');
    const { res: userApiRes } = await fetchWithJar(regularJar, '/api/ops/overview');
    assert.equal(userApiRes.status, 404, 'Regular user must receive 404 on /api/ops/overview');
    console.log('PASS Case 4: Regular user receives 404 on ops portal & API');

    // Case 5: Logged-in admin reaches 2FA gate, API blocked before PIN, rate limit triggers after 5 bad PINs
    const adminJar = await loginAs(TEST_ADMIN_EMAIL, TEST_PASSWORD);
    const { res: adminGateRes } = await fetchWithJar(adminJar, `/ops/${TEST_PORTAL_KEY}`);
    assert.equal(adminGateRes.status, 200, 'Admin user should load ops gate (200)');
    const gateHtml = await adminGateRes.text();
    assert.match(gateHtml, /noindex/i, 'Ops portal must emit noindex meta');

    const { res: lockedApiRes } = await fetchWithJar(adminJar, '/api/ops/overview');
    assert.equal(lockedApiRes.status, 404, 'API must return 404 before 2FA PIN unlock');

    for (let i = 1; i <= 5; i++) {
      const { res: badPinRes } = await fetchWithJar(adminJar, '/api/ops/auth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '198.51.100.10',
        },
        body: JSON.stringify({ portalKey: TEST_PORTAL_KEY, pin: 'wrong-pin' }),
      });
      assert.equal(badPinRes.status, 401, `Bad PIN attempt ${i} should return 401`);
    }
    const { res: rateLimitedRes } = await fetchWithJar(adminJar, '/api/ops/auth', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': '198.51.100.10',
      },
      body: JSON.stringify({ portalKey: TEST_PORTAL_KEY, pin: TEST_PIN }),
    });
    assert.equal(rateLimitedRes.status, 429, '6th attempt should trigger 429 rate limit');
    console.log('PASS Case 5: Pre-PIN block (404), noindex meta, and 5-failure 429 rate limit verified');

    // Case 6: Valid PIN from clean IP issues HttpOnly Strict ops_session cookie
    const { res: unlockRes, setCookies } = await fetchWithJar(adminJar, '/api/ops/auth', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': '198.51.100.20',
      },
      body: JSON.stringify({ portalKey: TEST_PORTAL_KEY, pin: TEST_PIN }),
    });
    assert.equal(unlockRes.status, 200, 'Valid PIN should unlock ops session');
    const opsCookieLine = setCookies.find((c) => c.startsWith('ops_session='));
    assert.ok(opsCookieLine, 'ops_session cookie must be set');
    assert.match(opsCookieLine, /HttpOnly/i, 'ops_session must be HttpOnly');
    assert.match(opsCookieLine, /SameSite=Strict/i, 'ops_session must be SameSite=Strict');
    console.log('PASS Case 6: Valid 2FA PIN issues HttpOnly SameSite=Strict ops_session cookie');

    // Case 7: Unlocked admin can call all ops endpoints, update user plan, record audit logs, and lock session
    const { res: overviewRes } = await fetchWithJar(adminJar, '/api/ops/overview');
    assert.equal(overviewRes.status, 200);
    const { res: usersRes } = await fetchWithJar(adminJar, '/api/ops/users?q=ops_test');
    assert.equal(usersRes.status, 200);
    const { res: targetsRes } = await fetchWithJar(adminJar, '/api/ops/targets');
    assert.equal(targetsRes.status, 200);
    const { res: partitionsRes } = await fetchWithJar(adminJar, '/api/ops/partitions');
    assert.equal(partitionsRes.status, 200);

    const { res: planRes } = await fetchWithJar(adminJar, `/api/ops/users/${testUserId}/plan`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan_tier: 'Starter', status: 'active' }),
    });
    assert.equal(planRes.status, 200, 'Plan update should return 200');

    const { res: auditRes } = await fetchWithJar(adminJar, '/api/ops/audit-logs');
    assert.equal(auditRes.status, 200);
    const auditBody = await auditRes.json();
    const actions = (auditBody.logs || []).map((l) => l.action);
    assert.ok(actions.includes('OPS_PIN_FAILED'), 'Audit logs must include OPS_PIN_FAILED');
    assert.ok(actions.includes('OPS_LOGIN_SUCCESS'), 'Audit logs must include OPS_LOGIN_SUCCESS');
    assert.ok(actions.includes('UPDATE_USER_PLAN'), 'Audit logs must include UPDATE_USER_PLAN');

    const { res: lockRes } = await fetchWithJar(adminJar, '/api/ops/auth', { method: 'DELETE' });
    assert.equal(lockRes.status, 200);
    const { res: afterLockRes } = await fetchWithJar(adminJar, '/api/ops/overview');
    assert.equal(afterLockRes.status, 404, 'Locked session must return 404 again');
    console.log('PASS Case 7: Full ops APIs, plan upgrade, audit logs, and session lock verified');

    console.log('\nALL OPS SECURITY VERIFICATION CHECKS PASSED!');
  } finally {
    if (serverProc && !serverProc.killed) {
      if (process.platform === 'win32') {
        spawn('taskkill', ['/pid', String(serverProc.pid), '/f', '/t'], { stdio: 'ignore' });
      } else {
        serverProc.kill('SIGTERM');
      }
    }

    // Clean up temporary test users and audit entries
    await pool.query('DELETE FROM admin_audit_logs WHERE admin_email = $1', [TEST_ADMIN_EMAIL]).catch(() => {});
    if (testUserId) {
      await pool.query('DELETE FROM users WHERE id = $1', [testUserId]).catch(() => {});
    }
    if (testAdminId) {
      await pool.query('DELETE FROM users WHERE id = $1', [testAdminId]).catch(() => {});
    }
    await pool.end();
  }
}

main().catch((err) => {
  console.error('[Verify] FAILED:', err);
  process.exit(1);
});
