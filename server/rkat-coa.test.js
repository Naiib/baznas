import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { once } from 'node:events';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import { newDb } from 'pg-mem';
import { migrateRkatCoa, registerRkatCoaRoutes, MUSTAHIK_DOCUMENT_TEMPLATES } from './rkat-coa.js';

function sqliteAdapter(sqliteDb) {
  const adapt=(sql,p=[])=>{const values=[];const text=sql.replace(/\$(\d+)/g,(_m,n)=>{values.push(p[Number(n)-1]);return '?';});return {text,values};};
  return { isPg:false, exec:(sql)=>sqliteDb.exec(sql), run:(sql,p=[])=>{const a=adapt(sql,p);return sqliteDb.run(a.text,a.values);}, query:async(sql,p=[])=>{const a=adapt(sql,p);return {rows:await sqliteDb.all(a.text,a.values)};}, all:(sql,p=[])=>{const a=adapt(sql,p);return sqliteDb.all(a.text,a.values);}, get:(sql,p=[])=>{const a=adapt(sql,p);return sqliteDb.get(a.text,a.values);} };
}

test('RKAT/COA migration is repeatable in SQLite and seeds five RKAT pillars', async (t) => {
  const raw=await open({filename:':memory:',driver:sqlite3.Database}); t.after(()=>raw.close());
  const db=sqliteAdapter(raw);
  await migrateRkatCoa(db); await migrateRkatCoa(db);
  assert.equal((await db.get('SELECT COUNT(*) AS n FROM rkat_accounts')).n,5);
  assert.equal((await db.get('SELECT COUNT(*) AS n FROM rkat_coa_migrations')).n,1);
  const rkat=(await db.get('SELECT id FROM rkat_accounts LIMIT 1')).id;
  await db.run("INSERT INTO coa_accounts(code,name,category,normal_balance) VALUES('TEST-1','Test','Zakat','debit')");
  const coa=(await db.get('SELECT id FROM coa_accounts LIMIT 1')).id;
  await db.run('INSERT INTO rkat_coa_mappings(rkat_id,coa_id) VALUES($1,$2)',[rkat,coa]);
  await assert.rejects(db.run('INSERT INTO rkat_coa_mappings(rkat_id,coa_id) VALUES($1,$2)',[rkat,coa]));
});

test('RKAT/COA migration is repeatable in PostgreSQL-compatible pg-mem', async () => {
  const pg = newDb({ autoCreateForeignKeyIndices:true, noAstCoverageCheck:true });
  const Pool=pg.adapters.createPg().Pool; const pool=new Pool();
  const db={isPg:true,exec:async(sql)=>{for(const statement of sql.split(';').map(s=>s.trim()).filter(Boolean))await pool.query(statement);},run:(sql,p=[])=>pool.query(sql,p),query:(sql,p=[])=>pool.query(sql,p),get:async(sql,p=[])=> (await pool.query(sql,p)).rows[0]};
  await migrateRkatCoa(db); await migrateRkatCoa(db);
  assert.equal(Number((await db.get('SELECT COUNT(*) AS n FROM rkat_accounts')).n),5);
  await pool.end();
});

test('RKAT routes enforce mutation RBAC, validate inputs, filter and soft-delete', async (t) => {
  const raw=await open({filename:':memory:',driver:sqlite3.Database}); t.after(()=>raw.close());
  const db=sqliteAdapter(raw); await migrateRkatCoa(db);
  const app=express(); app.use(express.json());
  let actor={id:1,role:'staff',division:'penyaluran'};
  registerRkatCoaRoutes(app,{authenticateToken:(req,_res,next)=>{req.user=actor;next();},getDb:()=>db});
  const server=app.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>server.close());
  const base=`http://127.0.0.1:${server.address().port}`;
  let response=await fetch(`${base}/api/rkat/accounts`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({code:'X-1',name:'Test',fiscal_year:2026,budget_amount:100,division:'penyaluran'})});
  assert.equal(response.status,403);
  actor={id:2,role:'admin'};
  response=await fetch(`${base}/api/rkat/accounts?fiscal_year=2026&is_active=true`); assert.equal(response.status,200); assert.equal((await response.json()).data.length,5);
  response=await fetch(`${base}/api/rkat/accounts`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({code:'X-1',name:'Test',fiscal_year:2026,budget_amount:100,division:'penyaluran'})}); assert.equal(response.status,201);
  const id=(await response.json()).data.id;
  response=await fetch(`${base}/api/rkat/accounts/${id}`,{method:'DELETE'}); assert.equal(response.status,200); assert.equal(Number((await response.json()).data.is_active),0);
  response=await fetch(`${base}/api/coa/accounts`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({code:'COA-1',name:'Kas Zakat',category:'Zakat',normal_balance:'debit'})}); assert.equal(response.status,201);
  const coaId=(await response.json()).data.id; const rkatId=(await db.get('SELECT id FROM rkat_accounts LIMIT 1')).id;
  actor={id:1,role:'staff'};
  response=await fetch(`${base}/api/coa/accounts/${coaId}`,{method:'DELETE'}); assert.equal(response.status,403);
  actor={id:2,role:'admin'};
  const mapping={rkat_id:rkatId,coa_id:coaId,allocation_percentage:75};
  response=await fetch(`${base}/api/rkat-coa-mappings`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(mapping)}); assert.equal(response.status,201);
  response=await fetch(`${base}/api/rkat-coa-mappings`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(mapping)}); assert.equal(response.status,409);
  response=await fetch(`${base}/api/rkat-coa-mappings`); assert.equal((await response.json()).data[0].coa_name,'Kas Zakat');
  response=await fetch(`${base}/api/coa/accounts/${coaId}`,{method:'DELETE'}); assert.equal(response.status,200); assert.equal(Number((await response.json()).data.is_active),0);
  response=await fetch(`${base}/api/coa/accounts?is_active=false`); assert.equal(response.status,200); assert.equal((await response.json()).data.length,1);
  response=await fetch(`${base}/api/coa/accounts/999999`,{method:'DELETE'}); assert.equal(response.status,404);
  response=await fetch(`${base}/api/rkat-coa-mappings/1`,{method:'DELETE'}); assert.equal(response.status,200);
});

test('only finance capabilities and privileged roles can mutate RKAT, COA and mappings', async (t) => {
  const raw=await open({filename:':memory:',driver:sqlite3.Database}); t.after(()=>raw.close());
  const db=sqliteAdapter(raw); await migrateRkatCoa(db);
  const app=express(); app.use(express.json());
  let actor={id:1,level:'staff',division:'Keuangan'};
  registerRkatCoaRoutes(app,{authenticateToken:(req,_res,next)=>{req.user=actor;next();},getDb:()=>db});
  const server=app.listen(0,'127.0.0.1'); await once(server,'listening'); t.after(()=>server.close());
  const base=`http://127.0.0.1:${server.address().port}`;
  const post=(path,body)=>fetch(`${base}${path}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
  const mutationCases=[
    ['/api/rkat/accounts',{code:'FIN-1',name:'Finance',fiscal_year:2026,budget_amount:1,division:'keuangan'}],
    ['/api/coa/accounts',{code:'FIN-COA-1',name:'Kas',category:'Zakat',normal_balance:'debit'}],
    ['/api/rkat-coa-mappings',{rkat_id:1,coa_id:1,allocation_percentage:50}],
  ];
  for (const [index,[path,body]] of mutationCases.entries()) {
    actor={id:10+index,level:'manager',division:'Keuangan',capabilities:['keuangan:system:manage']};
    assert.equal((await post(path,body)).status,201,`finance capability should authorize ${path}`);
  }
  for (const [index,[path,body]] of mutationCases.entries()) {
    actor={id:20+index,level:'manager',division:'Keuangan'};
    assert.equal((await post(path,body)).status,403,`finance manager without capability should be denied on ${path}`);
  }
  for (const denied of [
    {id:30,level:'staff',division:'Keuangan'},
    {id:31,level:'audit',division:'Keuangan'},
    {id:32,level:'manager',division:'Penerimaan'},
    {id:33,role:'manager_keuangan',division:'Keuangan'},
  ]) {
    actor=denied;
    for (const [path,body] of mutationCases) {
      assert.equal((await post(path,body)).status,403,`${denied.level}/${denied.division} should be denied on ${path}`);
    }
  }
  for (const [index,[path,body]] of mutationCases.entries()) {
    actor={id:40+index,role:['super_admin','admin','pimpinan'][index]};
    const privilegedBody=path==='/api/rkat/accounts'?{...body,code:`PRIV-${index}`}:path==='/api/coa/accounts'?{...body,code:`PRIV-COA-${index}`}:{rkat_id:2,coa_id:2,allocation_percentage:25};
    assert.equal((await post(path,privilegedBody)).status,201,`privileged role should authorize ${path}`);
  }
});

test('document contract preserves the attached form approval order and core fields', () => {
  assert.equal(MUSTAHIK_DOCUMENT_TEMPLATES.assessment_langsung.fields.includes('monthly_rent_amount'),true);
  assert.deepEqual(MUSTAHIK_DOCUMENT_TEMPLATES.mpzis.approval_labels,['Relawan BPP','Kabid II','Kepala SAI','Wakil Ketua II','Ketua BAZNAS Kota Tangerang']);
  assert.deepEqual(MUSTAHIK_DOCUMENT_TEMPLATES.ppd.approval_labels,['Staff BPP','Kabid BPP','Wkl. II','Kabag PKP','Plh. Wkl. III','Ketua']);
  assert.equal(MUSTAHIK_DOCUMENT_TEMPLATES.ppd.copies,3);
});
