import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { once } from 'node:events';
import pg from 'pg';
import { migrateRkatCoa, registerRkatCoaRoutes } from './rkat-coa.js';

const { Pool } = pg;
const databaseUrl = process.env.RKAT_COA_TEST_DATABASE_URL;

test('RKAT and COA list filters bind correctly on PostgreSQL 16', { skip: !databaseUrl }, async (t) => {
  const admin = new Pool({ connectionString: databaseUrl, max: 1 });
  const schema = `rkat_coa_test_${process.pid}_${Math.random().toString(16).slice(2, 10)}`;
  let db;
  let server;
  try {
    const version = await admin.query('SHOW server_version_num');
    assert.equal(String(version.rows[0].server_version_num).slice(0, 2), '16', 'regression must run on PostgreSQL 16');
    await admin.query(`CREATE SCHEMA ${schema}`);
    db = new Pool({ connectionString: databaseUrl, options: `-c search_path=${schema}`, max: 1 });
    const adapter = {
      isPg: true,
      exec: (sql) => db.query(sql),
      run: (sql, values = []) => db.query(sql, values),
      query: (sql, values = []) => db.query(sql, values),
    };
    await migrateRkatCoa(adapter);
    await db.query(`INSERT INTO rkat_accounts(code,name,fiscal_year,budget_amount,division,is_active) VALUES
      ('QA-2027-A','QA active',2027,10,'keuangan',TRUE),
      ('QA-2027-B','QA inactive',2027,20,'keuangan',FALSE),
      ('QA-2027-C','QA other division',2027,30,'penyaluran',TRUE)`);
    await db.query(`INSERT INTO coa_accounts(code,name,category,division,normal_balance,is_active) VALUES
      ('QA-COA-1','Zakat debit','Zakat','PKP','debit',TRUE),
      ('QA-COA-2','Zakat credit','Zakat','PKP','credit',TRUE),
      ('QA-COA-3','Infak debit','Infak','PKP','debit',TRUE)`);

    const app = express();
    registerRkatCoaRoutes(app, {
      authenticateToken: (req, _res, next) => { req.user = { role: 'admin' }; next(); },
      getDb: () => adapter,
    });
    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const baseUrl = `http://127.0.0.1:${server.address().port}`;

    const rkatAll = await fetch(`${baseUrl}/api/rkat/accounts`);
    assert.equal(rkatAll.status, 200);
    const rkatRows = (await rkatAll.json()).data;
    assert.deepEqual(rkatRows.map((row) => row.code).sort(), ['QA-2027-A', 'QA-2027-B', 'QA-2027-C', 'TC-00', 'TM-00', 'TP-00', 'TS-00', 'TT-00'].sort());
    const rkatFiltered = await fetch(`${baseUrl}/api/rkat/accounts?fiscal_year=2027&division=keuangan&is_active=true`);
    assert.equal(rkatFiltered.status, 200);
    const rkatFilteredRows = (await rkatFiltered.json()).data;
    assert.deepEqual(rkatFilteredRows.map((row) => row.code), ['QA-2027-A']);

    const coaAll = await fetch(`${baseUrl}/api/coa/accounts`);
    assert.equal(coaAll.status, 200);
    assert.deepEqual((await coaAll.json()).data.map((row) => row.code), ['QA-COA-1', 'QA-COA-2', 'QA-COA-3']);
    const coaFiltered = await fetch(`${baseUrl}/api/coa/accounts?category=Zakat&normal_balance=debit&is_active=true`);
    assert.equal(coaFiltered.status, 200);
    assert.deepEqual((await coaFiltered.json()).data.map((row) => row.code), ['QA-COA-1']);
  } finally {
    if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    try { await admin.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`); }
    finally {
      if (db) await db.end();
      await admin.end();
    }
  }
});
