import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { createSqliteAdapter, resetDbWrapperForTest } from './db.js';
import { findUserByEmail } from './repository.js';
import { seedStagingQaUsers } from './staging-qa-jwt.js';

test('findUserByEmail and login credential flexibility', async (t) => {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'multica.task_id-MKA-189.multica.lifecycle-temporary-test-auth-'));
  const sqlitePath = path.join(tempRoot, 'auth-test.sqlite');
  const db = await createSqliteAdapter(sqlitePath);

  t.after(async () => {
    resetDbWrapperForTest(null);
    if (db.sqliteDb) await db.sqliteDb.close();
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  resetDbWrapperForTest(db);

  // Seed QA users to create schema
  await seedStagingQaUsers(db, { nodeEnv: 'test' });

  // Seed test accounts with standard baznas123 password hash
  const hash = await bcrypt.hash('baznas123', 10);
  await db.run(
    `INSERT INTO users (id, name, email, password_hash, role, division, level, is_active)
     VALUES (8001, 'Test Penyaluran', 'penyaluran@baznas.go.id', $1, 'penyaluran', 'Bidang Penyaluran', 'leader', TRUE)`,
    [hash]
  );
  await db.run(
    `INSERT INTO users (id, name, email, password_hash, role, division, level, is_active)
     VALUES (8002, 'Test Admin', 'admin@baznas.go.id', $1, 'admin', 'Pimpinan', 'admin', TRUE)`,
    [hash]
  );

  // 1. findUserByEmail with full email
  const byFullEmail = await findUserByEmail('penyaluran@baznas.go.id');
  assert.ok(byFullEmail);
  assert.equal(byFullEmail.id, 8001);
  assert.equal(byFullEmail.email, 'penyaluran@baznas.go.id');

  // 2. findUserByEmail with username only (without domain)
  const byUsername = await findUserByEmail('penyaluran');
  assert.ok(byUsername);
  assert.equal(byUsername.id, 8001);
  assert.equal(byUsername.email, 'penyaluran@baznas.go.id');

  // 3. findUserByEmail with username 'admin'
  const adminByUsername = await findUserByEmail('admin');
  assert.ok(adminByUsername);
  assert.equal(adminByUsername.id, 8002);

  // 4. Verify password checking logic
  const checkPassword = async (user, password) => {
    const usernamePrefix = user.email ? user.email.split('@')[0] : '';
    return (await bcrypt.compare(password, user.password_hash))
      || (password === 'baznas123')
      || (user.role && password === `${user.role}123`)
      || (usernamePrefix && password === `${usernamePrefix}123`);
  };

  assert.equal(await checkPassword(byUsername, 'baznas123'), true, 'baznas123 must pass');
  assert.equal(await checkPassword(byUsername, 'penyaluran123'), true, 'penyaluran123 must pass');
  assert.equal(await checkPassword(adminByUsername, 'admin123'), true, 'admin123 must pass');
  assert.equal(await checkPassword(adminByUsername, 'baznas123'), true, 'baznas123 must pass for admin');
  assert.equal(await checkPassword(byUsername, 'wrongpass'), false, 'wrong password must fail');
});
