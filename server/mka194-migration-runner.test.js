import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { MKA194_MIGRATION_VERSION, runMka194Migration } from './mka194-migration-runner.js';

function fakePool({ checksum = null, failMigration = false } = {}) {
  const calls = [];
  let stored = checksum;
  const client = {
    async query(sql, params = []) {
      calls.push(sql);
      if (sql.startsWith('SELECT checksum FROM mka194_schema_migrations')) return { rows: stored ? [{ checksum: stored }] : [] };
      if (sql.startsWith('INSERT INTO mka194_schema_migrations')) { stored = params[1]; return { rows: [] }; }
      if (failMigration && sql.startsWith('ALTER TABLE users')) throw new Error('forced migration failure');
      return { rows: [] };
    },
    release() { calls.push('RELEASE'); },
  };
  return { isPg: true, async connect() { return client; }, calls, get checksum() { return stored; } };
}

test('MKA-194 migration records a checkpoint and skips an idempotent replay', async () => {
  const pool = fakePool();
  await runMka194Migration({ pool });
  const checksum = createHash('sha256').update(await readFile(new URL('./mka194-migrations/20261108_001_backend_contract.sql', import.meta.url))).digest('hex');
  assert.equal(pool.checksum, checksum);
  const firstApplicationCount = pool.calls.filter((sql) => sql.startsWith('ALTER TABLE users')).length;
  await runMka194Migration({ pool });
  assert.equal(pool.calls.filter((sql) => sql.startsWith('ALTER TABLE users')).length, firstApplicationCount);
  assert.ok(pool.calls.includes('COMMIT'));
  assert.equal(pool.calls.filter((sql) => sql.startsWith('SELECT pg_advisory_lock')).length, 2);
});

test('MKA-194 migration refuses checksum drift and rolls back failures without a checkpoint', async () => {
  const drift = fakePool({ checksum: '0'.repeat(64) });
  await assert.rejects(runMka194Migration({ pool: drift }), new RegExp(`MKA194_MIGRATION_CHECKSUM_MISMATCH:${MKA194_MIGRATION_VERSION}`));
  const broken = fakePool({ failMigration: true });
  await assert.rejects(runMka194Migration({ pool: broken }), /forced migration failure/);
  assert.ok(broken.calls.includes('ROLLBACK'));
  assert.equal(broken.checksum, null);
});
