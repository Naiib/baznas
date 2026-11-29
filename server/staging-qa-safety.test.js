import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  createStagingQaToken,
  STAGING_QA_PROFILES,
  seedStagingQaSessions,
  createStagingQaSession,
  seedStagingQaUsers,
  revokeStagingQaSession,
  assertSafeDisposableDatabase,
} from './staging-qa-jwt.js';
import { createSqliteAdapter, resetDbWrapperForTest } from './db.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const testSecret = process.env.STAGING_QA_JWT_SECRET || randomBytes(32).toString('base64url');

test('forced staging SQLite is deterministic and bypasses PostgreSQL/demo database', async (t) => {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'multica.task_id-MKA-196.multica.lifecycle-temporary-test-'));
  t.after(() => fs.rm(tempRoot, { recursive: true, force: true }));
  const sqlitePath = path.join(tempRoot, 'staging.sqlite');
  const demoPath = path.join(repoRoot, 'server', 'baznas_demo.db');
  const demoBefore = await fs.stat(demoPath).catch(() => null);
  const program = `
    import assert from 'node:assert/strict';
    import fs from 'node:fs';
    import { getDb } from './server/db.js';
    let poolFactoryCalls = 0;
    const db = await getDb({ env: process.env, poolFactory() { poolFactoryCalls++; throw new Error('PostgreSQL pool must not be created'); } });
    assert.equal(db.isPg, false);
    assert.equal(db.pool, null);
    assert.equal(poolFactoryCalls, 0);
    await db.exec('CREATE TABLE qa_probe (id INTEGER PRIMARY KEY, value TEXT)');
    await db.run('INSERT INTO qa_probe(value) VALUES ($1)', ['sqlite-selected']);
    assert.equal((await db.get('SELECT value FROM qa_probe')).value, 'sqlite-selected');
    assert.ok(fs.existsSync(process.env.SQLITE_PATH));
    await db.sqliteDb.close();
    console.log(JSON.stringify({ dbPath: process.env.SQLITE_PATH, poolFactoryCalls }));
  `;
  const child = spawnSync(process.execPath, ['--input-type=module', '-e', program], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: { ...process.env, NODE_ENV: 'test', FORCE_SQLITE: 'true', SQLITE_PATH: sqlitePath, DATABASE_URL: 'postgres://unused.invalid/baznas_db' },
  });
  assert.equal(child.status, 0, child.stderr || child.stdout);
  assert.match(child.stdout, new RegExp(sqlitePath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  const demoAfter = await fs.stat(demoPath).catch(() => null);
  assert.deepEqual(demoAfter && [demoAfter.ino, demoAfter.size, demoAfter.mtimeMs], demoBefore && [demoBefore.ino, demoBefore.size, demoBefore.mtimeMs]);
});

test('forced SQLite rejects ambiguous, risky and production configurations', () => {
  const program = `import { resolveForcedSqlitePath } from './server/db.js';\n` +
    `for (const env of [{ FORCE_SQLITE: 'true' }, { FORCE_SQLITE: 'false', SQLITE_PATH: '/tmp/qa.sqlite' }, { FORCE_SQLITE: 'true', SQLITE_PATH: './server/baznas_demo.db' }, { FORCE_SQLITE: 'true', SQLITE_PATH: '/tmp/qa.sqlite', NODE_ENV: 'production' }]) { let failed = false; try { resolveForcedSqlitePath(env); } catch { failed = true; } if (!failed) process.exitCode = 1; }`;
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', program], { cwd: repoRoot, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
});

test('staging QA JWT helper requires explicit test secret and rejects production', () => {
  assert.equal(Object.keys(STAGING_QA_PROFILES).length, 8);
  for (const profileName of Object.keys(STAGING_QA_PROFILES)) {
    assert.equal(typeof createStagingQaToken(profileName, { secret: testSecret, nodeEnv: 'test' }), 'string');
  }
  assert.throws(() => createStagingQaToken('staff', { secret: '', nodeEnv: 'test' }), /STAGING_QA_JWT_SECRET/);
  assert.throws(() => createStagingQaToken('staff', { secret: testSecret, nodeEnv: 'production' }), /cannot run in production/);
  const cli = spawnSync(process.execPath, ['server/staging-qa-jwt.js', 'staff'], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: { ...process.env, NODE_ENV: 'test', STAGING_QA_JWT_SECRET: testSecret },
  });
  assert.equal(cli.status, 0, cli.stderr);
  assert.equal(typeof cli.stdout.trim(), 'string');
  assert.ok(cli.stdout.trim().split('.').length === 3, 'CLI should emit a signed JWT');
  const productionCli = spawnSync(process.execPath, ['server/staging-qa-jwt.js', 'staff'], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: { ...process.env, NODE_ENV: 'production', STAGING_QA_JWT_SECRET: testSecret },
  });
  assert.equal(productionCli.status, 1);
  assert.match(productionCli.stderr, /cannot run in production/);
});

test('staging QA seeding and session creation fail-closed against production and unsafe databases', async () => {
  const dummyDb = { isPg: false, filename: '/tmp/safe_test.sqlite', run: async () => {}, exec: async () => {} };
  await assert.rejects(() => seedStagingQaSessions(dummyDb, { nodeEnv: 'production' }), /forbidden in production/);
  await assert.rejects(() => createStagingQaSession(dummyDb, 'staff', { nodeEnv: 'production' }), /forbidden in production/);
  await assert.rejects(() => seedStagingQaUsers(dummyDb, { nodeEnv: 'production' }), /forbidden in production/);
  await assert.rejects(() => revokeStagingQaSession(dummyDb, 'jti-1', 1, { nodeEnv: 'production' }), /forbidden in production/);
  await assert.rejects(() => assertSafeDisposableDatabase(dummyDb, { nodeEnv: 'production' }), /forbidden in production/);

  const fakeProdPg = {
    isPg: true,
    query: async () => ({ rows: [{ db_name: 'baznas_db' }] }),
  };
  await assert.rejects(() => assertSafeDisposableDatabase(fakeProdPg, { nodeEnv: 'test' }), /strictly forbidden on database "baznas_db"/);

  const fakeNonTestPg = {
    isPg: true,
    query: async () => ({ rows: [{ db_name: 'baznas_custom' }] }),
  };
  await assert.rejects(() => assertSafeDisposableDatabase(fakeNonTestPg, { nodeEnv: 'test' }), /Only disposable \*_test databases are allowed/);

  const fakeDemoSqlite = {
    isPg: false,
    sqliteDb: { config: { filename: '/var/www/server/baznas_demo.db' } },
  };
  await assert.rejects(() => assertSafeDisposableDatabase(fakeDemoSqlite, { nodeEnv: 'test' }), /cannot target baznas_demo\.db/);
});

test('HTTP authz accepts generated JWTs through application middleware', async (t) => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = testSecret;
  process.env.STAGING_QA_JWT_SECRET = testSecret;
  const { default: app, authenticateToken, requireCapability } = await import('./index.js');
  app.get('/api/qa/finance-system-manage', authenticateToken, requireCapability('keuangan:system:manage'), (_req, res) => res.json({ success: true }));
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  await new Promise((resolve, reject) => server.once('listening', resolve).once('error', reject));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const request = async (url, token) => fetch(`${baseUrl}${url}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });

  assert.equal((await request('/api/cache/stats')).status, 401);
  assert.equal((await request('/api/cache/stats', 'not-a-jwt')).status, 401);
  const adminToken = createStagingQaToken('super-admin');
  assert.equal((await request('/api/cache/stats', adminToken)).status, 200);
  for (const profileName of Object.keys(STAGING_QA_PROFILES).filter((name) => name !== 'super-admin')) {
    assert.equal((await request('/api/cache/stats', createStagingQaToken(profileName))).status, 403, `${profileName} must not have admin cache access`);
  }
  assert.equal((await request('/api/qa/finance-system-manage', createStagingQaToken('manager-keuangan-manage'))).status, 200);
  assert.equal((await request('/api/qa/finance-system-manage', adminToken)).status, 200);
  for (const profileName of Object.keys(STAGING_QA_PROFILES).filter((name) => !['manager-keuangan-manage', 'super-admin'].includes(name))) {
    assert.equal((await request('/api/qa/finance-system-manage', createStagingQaToken(profileName))).status, 403, `${profileName} must not have finance system manage`);
  }
});

test('disposable database session seeding enables full non-legacy authenticateToken validation and revocation', async (t) => {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'multica.task_id-MKA-196.multica.lifecycle-temporary-test-sessions-'));
  t.after(async () => {
    resetDbWrapperForTest(null);
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  const sqlitePath = path.join(tempRoot, 'qa-staging.sqlite');
  const db = await createSqliteAdapter(sqlitePath);
  t.after(async () => {
    if (db.sqliteDb) await db.sqliteDb.close();
  });

  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = testSecret;
  process.env.STAGING_QA_JWT_SECRET = testSecret;

  const sessions = await seedStagingQaSessions(db, { secret: testSecret, nodeEnv: 'test' });
  assert.equal(Object.keys(sessions).length, 8);

  const usersCount = await db.get('SELECT COUNT(*) AS count FROM users');
  assert.equal(usersCount.count, 8);

  const sessionsCount = await db.get('SELECT COUNT(*) AS count FROM auth_sessions');
  assert.equal(sessionsCount.count, 8);

  for (const [key, session] of Object.entries(sessions)) {
    assert.equal(session.profile, key);
    assert.equal(typeof session.token, 'string');
    assert.equal(session.token.split('.').length, 3);
    assert.equal(typeof session.jti, 'string');
    assert.ok(session.jti.length >= 16);
    assert.equal(session.user.id, STAGING_QA_PROFILES[key].id);
    assert.equal(session.user.email, STAGING_QA_PROFILES[key].email);
  }

  // Bind app to this disposable database
  resetDbWrapperForTest(db);

  const { default: app } = await import('./index.js');
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  await new Promise((resolve, reject) => server.once('listening', resolve).once('error', reject));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const request = async (url, token, options = {}) => fetch(`${baseUrl}${url}`, {
    ...options,
    headers: {
      ...(options.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  // 1. Super Admin with jti passes full authenticateToken (isAuthSessionActive + findUserById)
  const superAdminSession = sessions['super-admin'];
  const superAdminMe = await request('/api/auth/me', superAdminSession.token);
  assert.equal(superAdminMe.status, 200);
  const superAdminBody = await superAdminMe.json();
  assert.equal(superAdminBody.success, true);
  assert.equal(superAdminBody.user.id, 9101);
  assert.equal(superAdminBody.user.role, 'admin');
  assert.equal(superAdminBody.user.level, 'super_admin');
  assert.ok(superAdminBody.user.capabilities.includes('*:system:manage'));

  // 2. Staff profile with jti passes full authenticateToken
  const staffSession = sessions['staff'];
  const staffMe = await request('/api/auth/me', staffSession.token);
  assert.equal(staffMe.status, 200);
  const staffBody = await staffMe.json();
  assert.equal(staffBody.success, true);
  assert.equal(staffBody.user.id, 9105);
  assert.equal(staffBody.user.name, 'QA Staff');
  assert.equal(staffBody.user.role, 'penyaluran');

  // 3. Manager Keuangan with capability passes guarded endpoint
  const finManageSession = sessions['manager-keuangan-manage'];
  const finManageRes = await request('/api/qa/finance-system-manage', finManageSession.token);
  assert.equal(finManageRes.status, 200);

  // 4. Manager Keuangan without capability is rejected with 403
  const finNoManageSession = sessions['manager-keuangan-no-manage'];
  const finNoManageRes = await request('/api/qa/finance-system-manage', finNoManageSession.token);
  assert.equal(finNoManageRes.status, 403);

  // 5. Unknown/unseeded jti fails authenticateToken with 401
  const unseededToken = createStagingQaToken('staff', {
    jti: '00000000-0000-0000-0000-000000000000',
    secret: testSecret,
    nodeEnv: 'test',
  });
  const unseededRes = await request('/api/auth/me', unseededToken);
  assert.equal(unseededRes.status, 401);
  const unseededBody = await unseededRes.json();
  assert.match(unseededBody.message, /Sesi telah berakhir/);

  // 6. Revoking active session immediately revokes token with 401
  await revokeStagingQaSession(db, staffSession.jti, staffSession.user.id);
  const revokedMe = await request('/api/auth/me', staffSession.token);
  assert.equal(revokedMe.status, 401);
  const revokedBody = await revokedMe.json();
  assert.match(revokedBody.message, /Sesi telah berakhir/);

  // 7. Seeded users can also authenticate through POST /api/auth/login directly
  const loginRes = await request('/api/auth/login', null, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      email: 'qa-pic@baznas.test',
      password: 'StagingQaPassword123!',
    }),
  });
  assert.equal(loginRes.status, 200);
  const loginBody = await loginRes.json();
  assert.equal(loginBody.success, true);
  assert.ok(loginBody.token);
  assert.equal(loginBody.user.id, 9106);

  const picMe = await request('/api/auth/me', loginBody.token);
  assert.equal(picMe.status, 200);
  assert.equal((await picMe.json()).user.name, 'QA PIC');
});
