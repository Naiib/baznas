import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import os from 'node:os';
import path from 'node:path';
import { registerMka194Routes } from './mka194-routes.js';
import { actorHasCapability, resolveCapabilities } from './access-policy.js';

async function serve(app, run) {
  const server = app.listen(0);
  try { await new Promise((resolve) => server.once('listening', resolve)); await run(`http://127.0.0.1:${server.address().port}`); }
  finally { await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())); }
}

test('effective capabilities keep audit read-only and scope capabilities to database division and level', () => {
  const audit = resolveCapabilities({ role: 'penyaluran', division: 'Penyaluran', level: 'audit' });
  assert.ok(audit.includes('penyaluran:audit:read'));
  assert.ok(!audit.includes('penyaluran:execute'));
  assert.ok(!audit.includes('funds:allocate'));
  assert.ok(!audit.includes('business:write'));
  assert.ok(!audit.includes('task:update'));
  const finance = resolveCapabilities({ role: 'keuangan', division: 'Keuangan', level: 'manager' });
  assert.ok(finance.includes('keuangan:funds:allocate'));
  assert.ok(!finance.includes('penyaluran:funds:allocate'));
  const executive = resolveCapabilities({ role: 'penyaluran', division: 'Penyaluran', level: 'pimpinan' });
  assert.ok(executive.includes('penyaluran:report:read'));
  assert.ok(!executive.includes('report:read'));
  assert.ok(!executive.includes('mustahik:read'));
  const executor = resolveCapabilities({ role: 'keuangan', division: 'Keuangan', level: 'executor' });
  assert.ok(executor.includes('keuangan:ppd:verify'));
  assert.ok(!executor.includes('funds:allocate'));
  assert.ok(!actorHasCapability({ division: 'Keuangan', level: 'staff' }, 'funds:allocate'));
  assert.ok(!actorHasCapability({ division: 'Penerimaan', level: 'manager' }, 'keuangan:funds:allocate'));
});

test('audit, executor and Pimpinan cannot mutate routes in any division', () => {
  for (const division of ['penerimaan', 'penyaluran', 'keuangan']) {
    for (const level of ['audit', 'executor', 'pimpinan']) {
      const actor = { role: division, division, level };
      for (const target of ['penerimaan', 'penyaluran', 'keuangan']) {
        assert.equal(actorHasCapability(actor, `${target}:update`), false, `${level} ${division} must not update ${target}`);
      }
    }
  }
});

test('report aggregates apply keyword, ISO week, month and year filters for every division', async () => {
  const captured = [];
  const app = express();
  registerMka194Routes(app, {
    authenticateToken: (req, _res, next) => { req.user = { id: 2, effective_division: req.query.division, capabilities: ['report:read'] }; next(); },
    requireCapability: () => (_req, _res, next) => next(),
    getDb: async () => ({ query: async (sql, values) => { captured.push({ sql, values }); return { rows: [] }; } }),
  });
  await serve(app, async (base) => {
    for (const division of ['penerimaan', 'keuangan', 'penyaluran']) {
      const response = await fetch(`${base}/api/reports/aggregates?division=${division}&period=weekly&keyword=term&week=12&month=3&year=2026&program=Zakat`);
      assert.equal(response.status, 200);
    }
  });
  assert.equal(captured.length, 3);
  for (const { sql, values } of captured) {
    assert.match(sql, /EXTRACT\(YEAR FROM created_at\)/);
    assert.match(sql, /EXTRACT\(MONTH FROM created_at\)/);
    assert.match(sql, /EXTRACT\(WEEK FROM created_at\)/);
    assert.match(sql, /ILIKE \$\d+/);
    assert.match(sql, /program_name|fund_type|applications WHERE program/);
    assert.ok(values.includes(2026) && values.includes(3) && values.includes(12) && values.includes('%term%'));
  }
});

test('task and business report transitions persist idempotent notifications', async () => {
  const notificationWrites = [];
  const db = { query: async (sql, values) => {
    if (sql.startsWith('INSERT INTO work_tasks')) return { rows: [{ id: 15, title: 'Review case', status: 'pending', created_by: 1, assignee_id: 2, pic_id: 3 }] };
    if (sql.startsWith('INSERT INTO business_progress_reports')) return { rows: [{ id: 22, status: 'draft', created_by: 1 }] };
    if (sql.startsWith('UPDATE business_progress_reports')) return { rows: [{ id: 22, status: values[0], created_by: 1 }] };
    if (sql.startsWith('UPDATE beneficiary_business_profiles')) return { rows: [{ id: 9, baseline_turnover: values[0], business_type: values[1], program: values[2] }] };
    if (sql.startsWith('DELETE FROM beneficiary_business_profiles')) return { rows: [{ id: Number(values[0]) }] };
    if (sql.startsWith('INSERT INTO work_task_notifications')) { notificationWrites.push({ sql, values }); return { rows: [] }; }
    return { rows: [] };
  } };
  const app = express(); app.use(express.json());
  registerMka194Routes(app, {
    authenticateToken: (req, _res, next) => { req.user = { id: 1, effective_division: 'penyaluran' }; next(); },
    requireCapability: () => (_req, _res, next) => next(), getDb: async () => db,
  });
  await serve(app, async (base) => {
    const task = await fetch(`${base}/api/work-tasks`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: 'Review case', division: 'penyaluran', assignee_id: 2, pic_id: 3 }) });
    assert.equal(task.status, 201);
    const profileUpdate = await fetch(`${base}/api/business/profiles/9`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ business_type: 'Warung', baseline_turnover: 50 }) });
    assert.equal(profileUpdate.status, 200);
    const profileDelete = await fetch(`${base}/api/business/profiles/9`, { method: 'DELETE' });
    assert.equal(profileDelete.status, 200);
    const draft = await fetch(`${base}/api/business/profiles/9/reports`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ period_type: 'weekly', period_start: '2026-11-02', turnover: 30 }) });
    assert.equal(draft.status, 201);
    const submitted = await fetch(`${base}/api/business/reports/22/submit`, { method: 'POST' });
    assert.equal(submitted.status, 200);
    const reviewed = await fetch(`${base}/api/business/reports/22/approve`, { method: 'POST' });
    assert.equal(reviewed.status, 200);
  });
  assert.equal(notificationWrites.length, 4);
  assert.deepEqual(notificationWrites.map(({ values }) => values[3]), ['assigned', 'assigned', 'report_submitted', 'report_reviewed']);
  assert.ok(notificationWrites.every(({ sql }) => sql.includes('ON CONFLICT(event_key) DO NOTHING')));
});

test('task API denies missing capabilities before querying the database', async () => {
  let queried = false;
  const app = express();
  app.use(express.json());
  registerMka194Routes(app, {
    authenticateToken: (req, _res, next) => { req.user = { id: 1, effective_division: 'penerimaan', capabilities: [] }; next(); },
    requireCapability: (capability) => (req, res, next) => req.user.capabilities.includes(capability) ? next() : res.status(403).json({ success: false }),
    getDb: async () => { queried = true; return { query: async () => ({ rows: [] }) }; },
  });
  await serve(app, async (base) => {
    const response = await fetch(`${base}/api/work-tasks`);
    assert.equal(response.status, 403);
    assert.equal(queried, false);
  });
});

test('mustahik change history is paginated and visible only to assigned staff or Penyaluran managers', async () => {
  const calls = [];
  const app = express();
  let actor = { id: 5, level: 'staff', effective_division: 'penyaluran', capabilities: ['mustahik:read'] };
  const db = { query: async (sql, values) => {
    calls.push({ sql, values });
    if (sql.startsWith('SELECT 1 FROM mustahik')) {
      const permitted = values[1] || (values[2] && values[3] === 'penyaluran') || (values[4] === 5 && actor.id === 5);
      return { rows: permitted ? [{ '?column?': 1 }] : [] };
    }
    if (sql.startsWith('SELECT COUNT(*)')) return { rows: [{ total: 3 }] };
    if (sql.startsWith('SELECT e.id')) return { rows: [{ actor_id: 8, actor_role: 'staff', actor_division: 'penyaluran', field_name: 'phone', old_value: 'old', new_value: 'new', created_at: '2026-11-09T00:00:00Z' }] };
    return { rows: [] };
  } };
  registerMka194Routes(app, {
    authenticateToken: (req, _res, next) => { req.user = actor; next(); },
    requireCapability: () => (_req, _res, next) => next(),
    getDb: async () => db,
  });
  await serve(app, async (base) => {
    let changes = await fetch(`${base}/api/mustahik/44/changes?limit=20&offset=10`);
    assert.equal(changes.status, 200);
    const changeData = await changes.json();
    assert.equal(changeData.pagination.limit, 20);
    assert.equal(changeData.pagination.offset, 10);
    assert.equal(changeData.pagination.total, 3);
    assert.deepEqual(Object.keys(changeData.data[0]).sort(), ['actor_division', 'actor_id', 'actor_role', 'created_at', 'field_name', 'new_value', 'old_value']);
    assert.match(calls[2].sql, /actor_id,\s*COALESCE\(u.role, e.actor_level\) AS actor_role, e.actor_division/);
    assert.match(calls[2].sql, /old_value, e.new_value, e.created_at/);
    assert.deepEqual(calls[2].values, ['44', 20, 10]);
    actor = { id: 6, level: 'staff', effective_division: 'penyaluran', capabilities: ['mustahik:read'] };
    changes = await fetch(`${base}/api/mustahik/44/changes`);
    assert.equal(changes.status, 404);
    actor = { id: 7, level: 'manager', effective_division: 'penerimaan', capabilities: ['mustahik:read'] };
    changes = await fetch(`${base}/api/mustahik/44/changes`);
    assert.equal(changes.status, 404);
    actor = { id: 7, level: 'manager', effective_division: 'penyaluran', capabilities: ['mustahik:read'] };
    changes = await fetch(`${base}/api/mustahik/44/changes`);
    assert.equal(changes.status, 200);
    const desil = await (await fetch(`${base}/api/desil/reference`)).json();
    assert.equal(desil.data.verification_url, 'https://cekbansos.kemensos.go.id/');
    assert.equal(Object.hasOwn(desil.data, 'verification_url_pending_owner_decision'), false);
  });
});

test('task updates deny unassigned staff and cross-division managers while allowing assigned staff and same-division managers', async () => {
  const updates = [];
  const app = express(); app.use(express.json());
  let actor = { id: 2, level: 'staff', role: 'penyaluran', effective_division: 'penyaluran' };
  const db = { query: async (sql, values) => {
    if (sql.startsWith('UPDATE work_tasks')) {
      updates.push({ sql, values });
      const allowed = values[3] === 'penyaluran' && (values[4] || values[2] === 2 || values[2] === 3);
      return { rows: allowed ? [{ id: 9, status: values[0], created_by: 2, assignee_id: 2, pic_id: 3 }] : [] };
    }
    return { rows: [] };
  } };
  registerMka194Routes(app, {
    authenticateToken: (req, _res, next) => { req.user = actor; next(); },
    requireCapability: () => (_req, _res, next) => next(), getDb: async () => db,
  });
  await serve(app, async (base) => {
    const update = () => fetch(`${base}/api/work-tasks/9`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ status: 'completed' }) });
    assert.equal((await update()).status, 200); // assignee
    actor = { id: 3, level: 'staff', role: 'penyaluran', effective_division: 'penyaluran' };
    assert.equal((await update()).status, 200); // PIC
    actor = { id: 4, level: 'staff', role: 'penyaluran', effective_division: 'penyaluran' };
    assert.equal((await update()).status, 404); // unassigned staff
    actor = { id: 7, level: 'manager', role: 'penyaluran', effective_division: 'penerimaan' };
    assert.equal((await update()).status, 404); // cross-division manager
    actor = { id: 7, level: 'manager', role: 'penyaluran', effective_division: 'penyaluran' };
    assert.equal((await update()).status, 200); // same-division manager
  });
  assert.equal(updates.length, 5);
  assert.match(updates[0].sql, /division=\$4 AND \(\$5::boolean OR assignee_id=\$3 OR pic_id=\$3\)/);
  assert.equal(updates[0].values[4], false);
  assert.equal(updates[2].values[4], false);
  assert.equal(updates[3].values[4], true);
  assert.equal(updates[3].values[3], 'penerimaan');
  assert.equal(updates[4].values[4], true);
});

test('commitment API rejects overcommit and rolls back without inserting a commitment', async () => {
  const calls = [];
  const client = {
    async query(sql) {
      calls.push(sql);
      if (sql.startsWith('SELECT * FROM fund_allocations')) return { rows: [{ id: 3, amount: '100', status: 'approved' }] };
      if (sql.startsWith('SELECT COALESCE')) return { rows: [{ amount: '90' }] };
      return { rows: [] };
    },
    release() { calls.push('RELEASE'); },
  };
  const app = express();
  app.use(express.json());
  registerMka194Routes(app, {
    authenticateToken: (req, _res, next) => { req.user = { id: 4, effective_division: 'keuangan', capabilities: ['funds:commit'] }; next(); },
    requireCapability: (capability) => (req, res, next) => req.user.capabilities.includes(capability) ? next() : res.status(403).end(),
    getDb: async () => ({ pool: { connect: async () => client } }),
  });
  await serve(app, async (base) => {
    const response = await fetch(`${base}/api/funds/commitments`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ allocation_id: 3, application_id: 9, amount: 20 }) });
    assert.equal(response.status, 409);
    assert.equal((await response.json()).code, 'INSUFFICIENT_ALLOCATION');
    assert.ok(calls.includes('ROLLBACK'));
    assert.equal(calls.some((sql) => sql.startsWith('INSERT INTO fund_commitments')), false);
    assert.ok(calls.includes('RELEASE'));
  });
});

test('file delete resumes after unlink and finalize failures without exposing active missing metadata', async () => {
  const oldRoot = process.env.BUSINESS_PROGRESS_FILE_DIR;
  process.env.BUSINESS_PROGRESS_FILE_DIR = path.join(os.tmpdir(), `mka194-delete-${Date.now()}`);
  const records = new Map([[41, { id: 41, report_id: 8, filename: 'asset.jpg', delete_state: 'active' }]]);
  const disk = new Set(['asset.jpg']);
  let failUnlink = true;
  let failFinalize = true;
  const db = { async query(sql, values = []) {
    if (sql.startsWith('UPDATE business_progress_files SET delete_state')) {
      const row = records.get(Number(values[0]));
      if (!row || row.report_id !== Number(values[1])) return { rows: [] };
      row.delete_state = 'pending';
      return { rows: [{ filename: row.filename, delete_state: row.delete_state }] };
    }
    if (sql.startsWith('DELETE FROM business_progress_files')) {
      if (failFinalize) { failFinalize = false; throw new Error('injected finalize failure'); }
      records.delete(Number(values[0])); return { rows: [] };
    }
    return { rows: [] };
  } };
  const fileSystem = {
    async unlink(candidate) {
      if (failUnlink) { failUnlink = false; throw Object.assign(new Error('injected unlink failure'), { code: 'EIO' }); }
      const name = path.basename(candidate);
      if (!disk.delete(name)) throw Object.assign(new Error('missing'), { code: 'ENOENT' });
    },
  };
  const app = express();
  registerMka194Routes(app, { authenticateToken: (_req, _res, next) => next(), requireCapability: () => (_req, _res, next) => next(), getDb: async () => db, fileSystem });
  try {
    await serve(app, async (base) => {
      const url = `${base}/api/business/reports/8/files/41`;
      assert.equal((await fetch(url, { method: 'DELETE' })).status, 500);
      assert.equal(records.get(41).delete_state, 'pending');
      assert.ok(disk.has('asset.jpg'));
      assert.equal((await fetch(url, { method: 'DELETE' })).status, 500);
      assert.equal(records.get(41).delete_state, 'pending');
      assert.equal(disk.has('asset.jpg'), false);
      assert.equal((await fetch(url, { method: 'DELETE' })).status, 200);
      assert.equal(records.has(41), false);
      assert.equal(disk.has('asset.jpg'), false);
      assert.equal((await fetch(url, { method: 'DELETE' })).status, 404);
    });
  } finally {
    if (oldRoot === undefined) delete process.env.BUSINESS_PROGRESS_FILE_DIR;
    else process.env.BUSINESS_PROGRESS_FILE_DIR = oldRoot;
  }
});

test('upload cleanup retains a file when the metadata insert committed before its result was lost', async () => {
  const oldRoot = process.env.BUSINESS_PROGRESS_FILE_DIR;
  process.env.BUSINESS_PROGRESS_FILE_DIR = path.join(os.tmpdir(), `mka194-upload-${Date.now()}`);
  const files = new Map();
  let insertedFilename;
  const db = { async query(sql, values = []) {
    if (sql.startsWith('SELECT COUNT(*)')) return { rows: [{ count: 0 }] };
    if (sql.startsWith('INSERT INTO business_progress_files')) {
      insertedFilename = values[1];
      files.set(insertedFilename, { id: 71, filename: insertedFilename });
      throw new Error('injected lost insert response after commit');
    }
    if (sql.startsWith('SELECT id FROM business_progress_files WHERE filename')) return { rows: files.has(values[0]) ? [{ id: 71 }] : [] };
    return { rows: [] };
  } };
  const fileSystem = {
    async mkdir() {},
    async writeFile(filename) { files.set(`disk:${path.basename(filename)}`, filename); },
    async unlink(filename) { files.delete(`disk:${path.basename(filename)}`); },
  };
  const app = express();
  registerMka194Routes(app, { authenticateToken: (_req, _res, next) => next(), requireCapability: () => (_req, _res, next) => next(), getDb: async () => db, fileSystem });
  const png = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000049454e44ae426082', 'hex');
  try {
    await serve(app, async (base) => {
      const form = new FormData(); form.append('file', new Blob([png], { type: 'image/png' }), 'proof.png');
      assert.equal((await fetch(`${base}/api/business/reports/8/files`, { method: 'POST', body: form })).status, 500);
      assert.ok(files.has(insertedFilename), 'durable metadata remains present');
      assert.ok(files.has(`disk:${insertedFilename}`), 'the referenced file is not cleaned up');
    });
  } finally {
    if (oldRoot === undefined) delete process.env.BUSINESS_PROGRESS_FILE_DIR;
    else process.env.BUSINESS_PROGRESS_FILE_DIR = oldRoot;
  }
});
