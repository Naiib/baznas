import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createSqliteAdapter, resetDbWrapperForTest, DEFAULT_BAZNAS_ACCOUNTS, seedDefaultUsers } from './db.js';
import { seedStagingQaUsers } from './staging-qa-jwt.js';
import { migrateRkatCoa, seedRkatCoa2027 } from './rkat-coa.js';
import { findUserByEmail, createUser, updateUser, deleteUser, findUserById } from './repository.js';
import { resolveCapabilities, actorHasCapability, normalizeAccessActor, actorCanAccess } from './access-policy.js';

test('Integration: All 6 Account Levels Seeded in DB with Authentic Credentials & Scope Boundaries', async (t) => {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'multica.task_id-MKA-189.six-level-auth-'));
  const sqlitePath = path.join(tempRoot, 'six-level-test.sqlite');
  const db = await createSqliteAdapter(sqlitePath);

  t.after(async () => {
    resetDbWrapperForTest(null);
    if (db.sqliteDb) await db.sqliteDb.close();
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  resetDbWrapperForTest(db);

  // 1. Seed QA schema & default 6-level accounts
  await seedStagingQaUsers(db, { nodeEnv: 'test' });
  await seedDefaultUsers(db);
  await migrateRkatCoa(db);
  await seedRkatCoa2027(db);

  // Verify accounts in DB
  const users = await db.all('SELECT id, name, email, role, level, division, capabilities, is_active FROM users ORDER BY id ASC');
  assert.ok(users.length >= 9, 'Must seed at least 9 default operational accounts covering all 6 levels');

  // Verify Level 6: Super Admin
  const admin = await findUserByEmail('admin@baznas.go.id');
  assert.ok(admin, 'Admin must exist in DB');
  assert.equal(admin.level, 'super_admin');
  assert.equal(admin.role, 'admin');
  const adminActor = normalizeAccessActor(admin);
  assert.equal(adminActor.isAdmin, true);
  assert.equal(actorHasCapability(admin, '*:system:manage'), true);
  assert.equal(actorHasCapability(admin, 'penyaluran:manage'), true);
  assert.equal(actorHasCapability(admin, 'penerimaan:manage'), true);
  assert.equal(actorHasCapability(admin, 'keuangan:manage'), true);

  // Verify Level 5: Pimpinan
  const pimpinan = await findUserByEmail('pimpinan@baznas.go.id');
  assert.ok(pimpinan, 'Pimpinan must exist in DB');
  assert.equal(pimpinan.level, 'pimpinan');
  assert.equal(pimpinan.role, 'pimpinan');
  const pimpinanActor = normalizeAccessActor(pimpinan);
  assert.equal(pimpinanActor.isPimpinan, true);
  assert.equal(pimpinanActor.isAdmin, false);
  // Pimpinan can read across all 3 divisions
  assert.equal(actorHasCapability(pimpinan, 'penyaluran:read'), true);
  assert.equal(actorHasCapability(pimpinan, 'penerimaan:read'), true);
  assert.equal(actorHasCapability(pimpinan, 'keuangan:read'), true);
  // Pimpinan cannot execute operational database administration
  assert.equal(actorHasCapability(pimpinan, '*:system:manage'), false);

  // Verify Level 4: Audit (SPI)
  const audit = await findUserByEmail('audit@baznas.go.id');
  assert.ok(audit, 'Audit must exist in DB');
  assert.equal(audit.level, 'audit');
  assert.equal(audit.role, 'audit');
  const auditActor = normalizeAccessActor(audit);
  assert.equal(auditActor.isAudit, true);
  assert.equal(auditActor.isAdmin, false);
  // Audit has read across all 3 divisions
  assert.equal(actorHasCapability(audit, 'penyaluran:read'), true);
  assert.equal(actorHasCapability(audit, 'penerimaan:read'), true);
  assert.equal(actorHasCapability(audit, 'keuangan:read'), true);
  assert.equal(actorHasCapability(audit, 'audit:read'), true);
  // Audit strictly CANNOT mutate or approve
  assert.equal(actorHasCapability(audit, 'penyaluran:update'), false);
  assert.equal(actorHasCapability(audit, 'penyaluran:create'), false);
  assert.equal(actorHasCapability(audit, 'penyaluran:approve'), false);
  assert.equal(actorHasCapability(audit, 'keuangan:funds:commit'), false);

  // Verify Level 4: Pelaksana (Surveyor)
  const surveyor = await findUserByEmail('surveyor@baznas.go.id');
  assert.ok(surveyor, 'Surveyor must exist in DB');
  assert.equal(surveyor.level, 'pelaksana');
  assert.equal(surveyor.role, 'surveyor');
  assert.equal(actorHasCapability(surveyor, 'penyaluran:execute'), true);
  assert.equal(actorHasCapability(surveyor, 'penyaluran:task:read'), true);
  assert.equal(actorHasCapability(surveyor, 'penyaluran:ppd:verify'), true);
  // Pelaksana cannot approve MPZIS or commit funds
  assert.equal(actorHasCapability(surveyor, 'penyaluran:approve'), false);
  assert.equal(actorHasCapability(surveyor, 'keuangan:funds:commit'), false);

  // Verify Level 3: Manager Penyaluran
  const managerPenyaluran = await findUserByEmail('penyaluran@baznas.go.id');
  assert.ok(managerPenyaluran, 'Penyaluran Manager must exist in DB');
  assert.equal(managerPenyaluran.level, 'manager');
  assert.equal(actorHasCapability(managerPenyaluran, 'penyaluran:approve'), true);
  assert.equal(actorHasCapability(managerPenyaluran, 'penyaluran:funds:commit'), true);
  // Manager is scoped to their division, cannot approve other division items
  assert.equal(actorHasCapability(managerPenyaluran, 'penerimaan:funds:commit'), false);

  // Verify Level 3: Manager Keuangan
  const managerKeuangan = await findUserByEmail('keuangan@baznas.go.id');
  assert.ok(managerKeuangan, 'Keuangan Manager must exist in DB');
  assert.equal(managerKeuangan.level, 'manager');
  assert.equal(actorHasCapability(managerKeuangan, 'keuangan:funds:commit'), true);

  // Verify Level 2: PIC
  const pic = await findUserByEmail('pic@baznas.go.id');
  assert.ok(pic, 'PIC must exist in DB');
  assert.equal(pic.level, 'pic');
  assert.equal(actorHasCapability(pic, 'penyaluran:review'), true);
  assert.equal(actorHasCapability(pic, 'penyaluran:task:coordinate'), true);
  // PIC cannot approve
  assert.equal(actorHasCapability(pic, 'penyaluran:approve'), false);

  // Verify Level 1: Staff
  const staff = await findUserByEmail('staff@baznas.go.id');
  assert.ok(staff, 'Staff must exist in DB');
  assert.equal(staff.level, 'staff');
  assert.equal(actorHasCapability(staff, 'penyaluran:task:operate'), true);
  assert.equal(actorHasCapability(staff, 'penyaluran:business:write'), true);
  // Staff cannot review or approve
  assert.equal(actorHasCapability(staff, 'penyaluran:review'), false);
  assert.equal(actorHasCapability(staff, 'penyaluran:approve'), false);

  // 2. Test Username vs Email login flexibility for all levels
  const usernames = ['admin', 'pimpinan', 'audit', 'surveyor', 'penyaluran', 'keuangan', 'pic', 'staff', 'penerimaan'];
  for (const uname of usernames) {
    const userByUname = await findUserByEmail(uname);
    assert.ok(userByUname, `findUserByEmail must find user by username '${uname}'`);
    assert.ok(userByUname.email.includes(uname), `Found user email must match username prefix`);
  }

  // 3. Test Super Admin User Management (Create, Edit, Delete for Level 1-5)
  const newUser = await createUser({
    name: 'Muhammad Ihsan',
    email: 'ihsan@baznas.go.id',
    password_hash: await bcrypt.hash('baznas123', 10),
    role: 'penyaluran',
    division: 'Penyaluran',
    level: 'staff',
  });
  assert.ok(newUser);
  assert.equal(newUser.name, 'Muhammad Ihsan');
  assert.equal(newUser.level, 'staff');

  // Edit user: promote to Level 2 (PIC) and change division
  const updatedUser = await updateUser(newUser.id, {
    level: 'pic',
    division: 'Bidang Pendistribusian & Pendayagunaan',
  });
  assert.ok(updatedUser);
  assert.equal(updatedUser.level, 'pic');
  assert.equal(updatedUser.division, 'Bidang Pendistribusian & Pendayagunaan');

  // Delete user
  const deleted = await deleteUser(newUser.id);
  assert.ok(deleted);
  const checkDeleted = await findUserById(newUser.id);
  assert.equal(checkDeleted, null, 'User must no longer exist after delete');

  // 4. Test RKAT & COA 2027 imported mapping dataset
  const rkat2027 = await db.all('SELECT * FROM rkat_accounts WHERE fiscal_year = 2027');
  assert.equal(rkat2027.length, 263, 'Must import all 263 RKAT accounts from Mapping_RKAT_COA_2027.xlsx');

  const coaAccounts = await db.all('SELECT * FROM coa_accounts');
  assert.ok(coaAccounts.length >= 98, 'Must import all distinct COA accounts');

  const mappings2027 = await db.all('SELECT * FROM rkat_coa_mappings');
  assert.equal(mappings2027.length, 252, 'Must import all 252 mappings from Mapping_RKAT_COA_2027.xlsx');
});
