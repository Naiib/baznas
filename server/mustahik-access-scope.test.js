import test from 'node:test';
import assert from 'node:assert/strict';
import { listMustahik, getMustahikById } from './repository.js';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

const ppdStatuses = "'Pengajuan Dana (FPD)', 'Pengajuan Dana (PPD)'";

test('Finance list query constrains rows to the existing PPD workflow statuses', async () => {
  let query;
  const db = { all: async (value) => { query = value; return []; } };
  await listMustahik({ ppd_only: true }, db);
  assert.match(query, /EXISTS \(SELECT 1 FROM applications/);
  assert.match(query, new RegExp(`status IN \\(${ppdStatuses.replace(/[()]/g, '\\$&')}\\)`));
});

test('Finance detail scope and returned applications/PPD are restricted in repository queries', async () => {
  const queries = [];
  const db = {
    get: async (query) => {
      queries.push(query);
      return { id: 41, file_no: 'MST-SYNTHETIC', name: 'Synthetic Person', status: 'Pengajuan Dana (PPD)' };
    },
    all: async (query) => { queries.push(query); return []; },
  };
  const result = await getMustahikById(41, { ppdOnly: true, db });
  assert.match(queries[0], /EXISTS \(SELECT 1 FROM applications/);
  assert.match(queries[1], new RegExp(`status IN \\(${ppdStatuses.replace(/[()]/g, '\\$&')}\\)`));
  assert.match(queries[2], /application_id IS NULL/);
  assert.match(queries[2], new RegExp(`status IN \\(${ppdStatuses.replace(/[()]/g, '\\$&')}\\)`));
  assert.equal(queries.length, 3);
  assert.ok(result);
  assert.deepEqual(Object.keys(result).filter((key) => ['applications', 'ppd', 'assessments', 'mpzis', 'documents', 'wa_logs'].includes(key)).sort(), ['applications', 'ppd']);
});

test('mustahik detail returns only a case with the requesting staff member active assignment', async (t) => {
  const memory = await open({ filename: ':memory:', driver: sqlite3.Database });
  t.after(() => memory.close());
  await memory.exec(`
    CREATE TABLE mustahik (id INTEGER PRIMARY KEY, name TEXT, status TEXT, created_at TEXT, archived_at TEXT);
    CREATE TABLE mustahik_case_assignments (mustahik_id INTEGER, user_id INTEGER, ended_at TEXT);
    CREATE TABLE applications (id INTEGER, mustahik_id INTEGER, status TEXT, applied_at TEXT);
    CREATE TABLE assessments (id INTEGER, mustahik_id INTEGER, created_at TEXT, photos TEXT);
    CREATE TABLE mpzis (id INTEGER, mustahik_id INTEGER, application_id INTEGER, created_at TEXT);
    CREATE TABLE ppd (id INTEGER, mustahik_id INTEGER, application_id INTEGER, created_at TEXT, fund_source TEXT);
    CREATE TABLE documents (id INTEGER, mustahik_id INTEGER, uploaded_at TEXT);
    CREATE TABLE wa_logs (id INTEGER, mustahik_id INTEGER, sent_at TEXT);
    INSERT INTO mustahik (id, name) VALUES (1, 'Assigned'), (2, 'Unassigned'), (3, 'Other staff');
    INSERT INTO mustahik_case_assignments VALUES (1, 7, NULL), (3, 8, NULL), (2, 7, '2026-01-01');
  `);
  const db = {
    get: (sql, args) => memory.get(sql.replace(/\$\d+/g, '?'), args),
    all: (sql, args) => memory.all(sql.replace(/\$\d+/g, '?'), args),
  };

  assert.equal((await getMustahikById(1, { assignedUserId: 7, db })).name, 'Assigned');
  assert.equal(await getMustahikById(2, { assignedUserId: 7, db }), null);
  assert.equal(await getMustahikById(3, { assignedUserId: 7, db }), null);
  assert.equal((await getMustahikById(2, { db })).name, 'Unassigned'); // manager/policy-approved callers use the unscoped repository path
});
