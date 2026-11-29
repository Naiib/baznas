import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const MKA194_MIGRATION_VERSION = '20261108_001';
export const MKA194_MIGRATION_LOCK_KEY = 20261108001;
const migrationFile = path.join(path.dirname(fileURLToPath(import.meta.url)), 'mka194-migrations', `${MKA194_MIGRATION_VERSION}_backend_contract.sql`);

export async function runMka194Migration({ pool, file = migrationFile }) {
  if (pool?.isPg !== true || typeof pool.connect !== 'function') throw new Error('MKA194_MIGRATION_REQUIRES_POSTGRES');
  const bytes = await readFile(file);
  const sql = bytes.toString('utf8');
  const checksum = createHash('sha256').update(bytes).digest('hex');
  const client = await pool.connect();
  let locked = false;
  let errorFromRun = null;
  let released = false;
  try {
    await client.query('SELECT pg_advisory_lock($1)', [MKA194_MIGRATION_LOCK_KEY]);
    locked = true;
    await client.query('CREATE TABLE IF NOT EXISTS mka194_schema_migrations (version VARCHAR(40) PRIMARY KEY, checksum CHAR(64) NOT NULL, applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP)');
    const applied = (await client.query('SELECT checksum FROM mka194_schema_migrations WHERE version=$1', [MKA194_MIGRATION_VERSION])).rows[0];
    if (applied && applied.checksum !== checksum) throw new Error(`MKA194_MIGRATION_CHECKSUM_MISMATCH:${MKA194_MIGRATION_VERSION}`);
    if (!applied) {
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('INSERT INTO mka194_schema_migrations(version,checksum) VALUES($1,$2)', [MKA194_MIGRATION_VERSION, checksum]);
        await client.query('COMMIT');
      } catch (error) {
        try { await client.query('ROLLBACK'); } catch (rollbackError) { error.rollbackError = rollbackError; }
        throw error;
      }
    }
  } catch (error) {
    errorFromRun = error;
    throw error;
  } finally {
    if (locked) {
      try { await client.query('SELECT pg_advisory_unlock($1)', [MKA194_MIGRATION_LOCK_KEY]); }
      catch (unlockError) {
        if (errorFromRun) errorFromRun.unlockError = unlockError;
        client.release(unlockError);
        released = true;
        if (!errorFromRun) throw unlockError;
      }
    }
    if (!released) client.release();
  }
}
