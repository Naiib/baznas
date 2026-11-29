import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import pg from 'pg';

const connectionString = process.env.TEST_PG_URL;

test('PostgreSQL serializes concurrent public registration allocations', { skip: !connectionString }, async () => {
  const pool = new pg.Pool({ connectionString, max: 16 });
  const schema = `registration_race_${randomUUID().replaceAll('-', '')}`;
  const lockKey = `public-registration-race:${schema}`;
  const now = new Date();
  const day = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}`;
  try {
    await pool.query(`CREATE SCHEMA ${schema}`);
    await pool.query(`CREATE TABLE ${schema}.mustahik (registration_code TEXT UNIQUE NOT NULL)`);
    const allocate = async () => {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [lockKey]);
        const { rows } = await client.query(
          `SELECT COALESCE(MAX(SUBSTRING(registration_code FROM 20 FOR 4)::INTEGER),0)+1 AS next
             FROM ${schema}.mustahik WHERE registration_code LIKE $1`,
          [`BAZ.KT-2-PK-${day}-%`],
        );
        // Keep the transaction lock held long enough to overlap all callers.
        await new Promise((resolve) => setTimeout(resolve, 8));
        const sequence = Number(rows[0].next);
        const code = `BAZ.KT-2-PK-${day}-${String(sequence).padStart(4, '0')}`;
        await client.query(`INSERT INTO ${schema}.mustahik (registration_code) VALUES ($1)`, [code]);
        await client.query('COMMIT');
        return code;
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    };
    const codes = await Promise.all(Array.from({ length: 12 }, allocate));
    assert.equal(new Set(codes).size, 12);
    assert.deepEqual(codes.map((code) => Number(code.slice(-4))).sort((a, b) => a - b), Array.from({ length: 12 }, (_, i) => i + 1));
  } finally {
    await pool.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await pool.end();
  }
});
