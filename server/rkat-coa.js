import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { actorHasCapability } from './access-policy.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MIGRATION = `
CREATE TABLE IF NOT EXISTS rkat_accounts (
  id SERIAL PRIMARY KEY,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  fiscal_year INTEGER NOT NULL CHECK (fiscal_year BETWEEN 2000 AND 2200),
  budget_amount NUMERIC(18,2) NOT NULL CHECK (budget_amount >= 0),
  division TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (code, fiscal_year)
);
CREATE TABLE IF NOT EXISTS coa_accounts (
  id SERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  division TEXT NOT NULL DEFAULT 'PKP',
  normal_balance TEXT NOT NULL CHECK (normal_balance IN ('debit','credit')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS rkat_coa_mappings (
  id SERIAL PRIMARY KEY,
  rkat_id INTEGER NOT NULL REFERENCES rkat_accounts(id) ON DELETE RESTRICT,
  coa_id INTEGER NOT NULL REFERENCES coa_accounts(id) ON DELETE RESTRICT,
  allocation_percentage NUMERIC(5,2) NOT NULL DEFAULT 100 CHECK (allocation_percentage > 0 AND allocation_percentage <= 100),
  notes TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (rkat_id, coa_id)
);
CREATE TABLE IF NOT EXISTS rkat_coa_migrations (
  version TEXT PRIMARY KEY,
  applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
`;

export async function seedRkatCoa2027(db) {
  try {
    const dataFile = path.join(__dirname, 'data', 'rkat_coa_2027_data.json');
    if (!fs.existsSync(dataFile)) return;
    const { rkat, coa, mappings } = JSON.parse(fs.readFileSync(dataFile, 'utf8'));

    // 1. Insert COA accounts
    for (const c of coa) {
      await db.run(
        `INSERT INTO coa_accounts (code, name, category, division, normal_balance, is_active)
         VALUES ($1, $2, $3, $4, $5, TRUE)
         ON CONFLICT (code) DO NOTHING`,
        [c.code, c.name, c.category, c.division || 'PKP', c.normal_balance]
      );
    }

    // 2. Insert RKAT 2027 accounts
    for (const r of rkat) {
      await db.run(
        `INSERT INTO rkat_accounts (code, name, fiscal_year, budget_amount, division, is_active)
         VALUES ($1, $2, $3, $4, $5, TRUE)
         ON CONFLICT (code, fiscal_year) DO NOTHING`,
        [r.code, r.name, r.fiscal_year, r.budget_amount, r.division]
      );
    }

    // 3. Insert Mappings
    for (const m of mappings) {
      const rkatRow = await db.get('SELECT id FROM rkat_accounts WHERE code = $1 AND fiscal_year = 2027', [m.rkat_code]);
      const coaRow = await db.get('SELECT id FROM coa_accounts WHERE code = $1', [m.coa_code]);
      if (rkatRow && coaRow) {
        await db.run(
          `INSERT INTO rkat_coa_mappings (rkat_id, coa_id, allocation_percentage, notes, is_active)
           VALUES ($1, $2, $3, $4, TRUE)
           ON CONFLICT (rkat_id, coa_id) DO NOTHING`,
          [rkatRow.id, coaRow.id, m.allocation_percentage, m.notes || null]
        );
      }
    }
  } catch (err) {
    console.warn('seedRkatCoa2027 notice (non-fatal):', err.message);
  }
}

export async function migrateRkatCoa(db) {
  const sql = db.isPg ? MIGRATION : MIGRATION.replace(/SERIAL\s+PRIMARY\s+KEY/gi, 'INTEGER PRIMARY KEY AUTOINCREMENT');
  await db.exec(sql);
  await db.run("INSERT INTO rkat_coa_migrations(version) VALUES($1) ON CONFLICT(version) DO NOTHING", ['20261111_001']);
  // These are the five BAZNAS program pillars. The initial accounts are zero-budget
  // templates; fiscal-year allocations are entered by authorized finance staff.
  const pillars = [
    ['TC-00', 'Tangerang Cerdas'], ['TM-00', 'Tangerang Makmur'], ['TS-00', 'Tangerang Sehat'],
    ['TP-00', 'Tangerang Peduli'], ['TT-00', 'Tangerang Takwa'],
  ];
  for (const [code, name] of pillars) {
    await db.run(`INSERT INTO rkat_accounts(code,name,fiscal_year,budget_amount,division,is_active)
      VALUES($1,$2,2026,0,'penyaluran',TRUE) ON CONFLICT(code,fiscal_year) DO NOTHING`, [code,name]);
  }
}

function fail(status, code, message) { return Object.assign(new Error(message), { status, code }); }
const clean = (v) => typeof v === 'string' ? v.trim() : v;
const bool = (v) => v === true || v === 'true' || v === 1 || v === '1';
function code(v, label) { const s = clean(v); if (typeof s !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._/-]{0,39}$/.test(s)) throw fail(422,'INVALID_INPUT',`${label} tidak valid.`); return s; }
function name(v, label) { const s = clean(v); if (typeof s !== 'string' || !s || s.length > 200) throw fail(422,'INVALID_INPUT',`${label} wajib diisi (maksimal 200 karakter).`); return s; }
function positiveYear(v) { const n=Number(v); if(!Number.isInteger(n)||n<2000||n>2200) throw fail(422,'INVALID_INPUT','Tahun anggaran tidak valid.'); return n; }
function positiveId(v,label='id') { const n=Number(v); if(!Number.isSafeInteger(n)||n<1) throw fail(422,'INVALID_INPUT',`${label} tidak valid.`); return n; }
function activeActor(req) {
  const user = req.user || {};
  const level = String(user.level || '').trim().toLowerCase().replace(/[ -]+/g, '_');
  const role = String(user.role || '').trim().toLowerCase().replace(/[ -]+/g, '_');
  return actorHasCapability(user, 'keuangan:system:manage') ||
    actorHasCapability(user, 'system:manage') ||
    actorHasCapability(user, '*:system:manage') ||
    ['super_admin', 'admin', 'pimpinan'].includes(level) ||
    ['super_admin', 'admin', 'pimpinan'].includes(role);
}
function guard(req,res,next) { if(!req.user) return res.status(401).json({success:false,code:'AUTH_REQUIRED'}); if(!activeActor(req)) return res.status(403).json({success:false,code:'FORBIDDEN'}); next(); }
function sendError(res,e) { const constraint = ['23505','23503','SQLITE_CONSTRAINT','SQLITE_CONSTRAINT_UNIQUE','SQLITE_CONSTRAINT_FOREIGNKEY'].includes(e.code); const status=e.status || (constraint?409:500); res.status(status).json({success:false,code:e.code || (constraint?'CONSTRAINT_CONFLICT':'RKAT_COA_ERROR'),message:e.status || constraint ? e.message : 'Permintaan gagal diproses.'}); }
function budget(v) { const n=Number(v); if(!Number.isFinite(n)||n<0)throw fail(422,'INVALID_INPUT','Pagu harus berupa angka nol atau lebih.'); return n; }
const q = async (db, sql, values=[]) => (await db.query(sql,values)).rows || [];

function whereFilters(filters) {
  const clauses = [];
  const values = [];
  for (const [column, value] of filters) {
    if (value === undefined || value === null) continue;
    values.push(value);
    clauses.push(`${column}=$${values.length}`);
  }
  return { where: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', values };
}

export function registerRkatCoaRoutes(app,{authenticateToken,getDb}) {
  const auth=(req,res,next)=>authenticateToken(req,res,next);
  app.get('/api/penyaluran/document-templates',auth,(_req,res)=>res.json({success:true,data:MUSTAHIK_DOCUMENT_TEMPLATES}));
  app.get('/api/rkat/accounts',auth,async(req,res)=>{try{const filters=whereFilters([['fiscal_year',req.query.fiscal_year?positiveYear(req.query.fiscal_year):undefined],['division',req.query.division||undefined],['is_active',req.query.is_active===undefined?undefined:bool(req.query.is_active)]]);const rows=await q(await getDb(),`SELECT * FROM rkat_accounts ${filters.where} ORDER BY fiscal_year DESC,code`,filters.values);res.json({success:true,data:rows});}catch(e){sendError(res,e);}});
  app.post('/api/rkat/accounts',auth,guard,async(req,res)=>{try{const b=req.body||{};const r=await q(await getDb(),'INSERT INTO rkat_accounts(code,name,fiscal_year,budget_amount,division,is_active) VALUES($1,$2,$3,$4,$5,$6) RETURNING *',[code(b.code,'Kode'),name(b.name,'Nama'),positiveYear(b.fiscal_year),budget(b.budget_amount),name(b.division,'Divisi'),b.is_active===undefined?true:bool(b.is_active)]);res.status(201).json({success:true,data:r[0]});}catch(e){sendError(res,e);}});
  app.put('/api/rkat/accounts/:id',auth,guard,async(req,res)=>{try{const b=req.body||{};const r=await q(await getDb(),'UPDATE rkat_accounts SET code=$1,name=$2,fiscal_year=$3,budget_amount=$4,division=$5,is_active=$6,updated_at=CURRENT_TIMESTAMP WHERE id=$7 RETURNING *',[code(b.code,'Kode'),name(b.name,'Nama'),positiveYear(b.fiscal_year),budget(b.budget_amount),name(b.division,'Divisi'),bool(b.is_active),req.params.id]);if(!r[0])return res.status(404).json({success:false,code:'NOT_FOUND'});res.json({success:true,data:r[0]});}catch(e){sendError(res,e);}});
  app.delete('/api/rkat/accounts/:id',auth,guard,async(req,res)=>{try{const r=await q(await getDb(),'UPDATE rkat_accounts SET is_active=FALSE,updated_at=CURRENT_TIMESTAMP WHERE id=$1 RETURNING *',[req.params.id]);if(!r[0])return res.status(404).json({success:false,code:'NOT_FOUND'});res.json({success:true,data:r[0]});}catch(e){sendError(res,e);}});
  app.get('/api/coa/accounts',auth,async(req,res)=>{try{const filters=whereFilters([['category',req.query.category||undefined],['normal_balance',req.query.normal_balance||undefined],['is_active',req.query.is_active===undefined?undefined:bool(req.query.is_active)]]);const rows=await q(await getDb(),`SELECT * FROM coa_accounts ${filters.where} ORDER BY code`,filters.values);res.json({success:true,data:rows});}catch(e){sendError(res,e);}});
  app.post('/api/coa/accounts',auth,guard,async(req,res)=>{try{const b=req.body||{};if(!['debit','credit'].includes(b.normal_balance))throw fail(422,'INVALID_INPUT','Saldo normal harus debit atau credit.');const r=await q(await getDb(),'INSERT INTO coa_accounts(code,name,category,division,normal_balance,is_active) VALUES($1,$2,$3,$4,$5,$6) RETURNING *',[code(b.code,'Kode COA'),name(b.name,'Nama'),name(b.category,'Kategori'),clean(b.division)||'PKP',b.normal_balance,b.is_active===undefined?true:bool(b.is_active)]);res.status(201).json({success:true,data:r[0]});}catch(e){sendError(res,e);}});
  app.put('/api/coa/accounts/:id',auth,guard,async(req,res)=>{try{const b=req.body||{};if(!['debit','credit'].includes(b.normal_balance))throw fail(422,'INVALID_INPUT','Saldo normal harus debit atau credit.');const r=await q(await getDb(),'UPDATE coa_accounts SET code=$1,name=$2,category=$3,division=$4,normal_balance=$5,is_active=$6,updated_at=CURRENT_TIMESTAMP WHERE id=$7 RETURNING *',[code(b.code,'Kode COA'),name(b.name,'Nama'),name(b.category,'Kategori'),clean(b.division)||'PKP',b.normal_balance,bool(b.is_active),req.params.id]);if(!r[0])return res.status(404).json({success:false,code:'NOT_FOUND'});res.json({success:true,data:r[0]});}catch(e){sendError(res,e);}});
  app.delete('/api/coa/accounts/:id',auth,guard,async(req,res)=>{try{const r=await q(await getDb(),'UPDATE coa_accounts SET is_active=FALSE,updated_at=CURRENT_TIMESTAMP WHERE id=$1 RETURNING *',[positiveId(req.params.id)]);if(!r[0])return res.status(404).json({success:false,code:'NOT_FOUND'});res.json({success:true,data:r[0]});}catch(e){sendError(res,e);}});
  app.get('/api/rkat-coa-mappings',auth,async(_req,res)=>{try{res.json({success:true,data:await q(await getDb(),`SELECT m.*,r.code AS rkat_code,r.name AS rkat_name,r.fiscal_year,c.code AS coa_code,c.name AS coa_name,c.category AS coa_category FROM rkat_coa_mappings m JOIN rkat_accounts r ON r.id=m.rkat_id JOIN coa_accounts c ON c.id=m.coa_id ORDER BY r.code,c.code`)});}catch(e){sendError(res,e);}});
  app.post('/api/rkat-coa-mappings',auth,guard,async(req,res)=>{try{const b=req.body||{};const pct=Number(b.allocation_percentage??100);if(!Number.isFinite(pct)||pct<=0||pct>100)throw fail(422,'INVALID_INPUT','Persentase alokasi harus lebih dari 0 sampai 100.');const r=await q(await getDb(),'INSERT INTO rkat_coa_mappings(rkat_id,coa_id,allocation_percentage,notes,is_active) VALUES($1,$2,$3,$4,$5) RETURNING *',[positiveId(b.rkat_id,'rkat_id'),positiveId(b.coa_id,'coa_id'),pct,clean(b.notes)||null,b.is_active===undefined?true:bool(b.is_active)]);res.status(201).json({success:true,data:r[0]});}catch(e){sendError(res,e);}});
  app.delete('/api/rkat-coa-mappings/:id',auth,guard,async(req,res)=>{try{const r=await q(await getDb(),'DELETE FROM rkat_coa_mappings WHERE id=$1 RETURNING id',[positiveId(req.params.id)]);if(!r[0])return res.status(404).json({success:false,code:'NOT_FOUND'});res.json({success:true,data:{id:r[0].id}});}catch(e){sendError(res,e);}});

  // AI-Ready Smart Import & Batch Upload Endpoint for RKAT & COA
  app.post('/api/rkat-coa/batch-import', auth, guard, async (req, res) => {
    try {
      const { rkat = [], coa = [], mappings = [] } = req.body || {};
      const db = await getDb();
      let rkatCount = 0;
      let coaCount = 0;
      let mappingCount = 0;

      // 1. Process COA
      for (const c of coa) {
        if (c.code && c.name) {
          await db.run(
            `INSERT INTO coa_accounts (code, name, category, division, normal_balance, is_active)
             VALUES ($1, $2, $3, $4, $5, TRUE)
             ON CONFLICT (code) DO UPDATE SET name = $2, category = $3, normal_balance = $5`,
            [String(c.code).trim(), String(c.name).trim(), String(c.category || 'Umum').trim(), String(c.division || 'PKP').trim(), c.normal_balance === 'credit' ? 'credit' : 'debit']
          );
          coaCount++;
        }
      }

      // 2. Process RKAT
      for (const r of rkat) {
        if (r.code && r.name) {
          const year = Number(r.fiscal_year) || 2027;
          const budget = Number(r.budget_amount) || 0;
          await db.run(
            `INSERT INTO rkat_accounts (code, name, fiscal_year, budget_amount, division, is_active)
             VALUES ($1, $2, $3, $4, $5, TRUE)
             ON CONFLICT (code, fiscal_year) DO UPDATE SET name = $2, budget_amount = $4, division = $5`,
            [String(r.code).trim(), String(r.name).trim(), year, budget, String(r.division || 'penyaluran').trim()]
          );
          rkatCount++;
        }
      }

      // 3. Process Mappings
      for (const m of mappings) {
        if (m.rkat_code && m.coa_code) {
          const rkatRow = await db.get('SELECT id FROM rkat_accounts WHERE code = $1 AND fiscal_year = 2027', [m.rkat_code]);
          const coaRow = await db.get('SELECT id FROM coa_accounts WHERE code = $1', [m.coa_code]);
          if (rkatRow && coaRow) {
            await db.run(
              `INSERT INTO rkat_coa_mappings (rkat_id, coa_id, allocation_percentage, notes, is_active)
               VALUES ($1, $2, $3, $4, TRUE)
               ON CONFLICT (rkat_id, coa_id) DO UPDATE SET allocation_percentage = $3, notes = $4`,
              [rkatRow.id, coaRow.id, Number(m.allocation_percentage) || 100, m.notes || null]
            );
            mappingCount++;
          }
        }
      }

      res.status(201).json({
        success: true,
        message: `Batch import berhasil: ${rkatCount} RKAT, ${coaCount} COA, dan ${mappingCount} relasi pemetaan.`,
        data: { rkat_count: rkatCount, coa_count: coaCount, mapping_count: mappingCount }
      });
    } catch (e) {
      sendError(res, e);
    }
  });
}

export const MUSTAHIK_DOCUMENT_TEMPLATES = Object.freeze({
  assessment_langsung: Object.freeze({code:'ASSESSMENT_LANGSUNG_MUSTAHIK', fields:['husband_name','wife_name','child_count','house_ownership','address_matches_ktp','monthly_rent_amount','husband_occupation','husband_monthly_income','wife_occupation','wife_monthly_income','child_occupation','child_monthly_support','assistance_request','applied_to_baznas_before','previous_application_year']}),
  f_bpp_04: Object.freeze({code:'F-BPP/04', fields:['surveyor_name','surveyor_phone','survey_day','survey_date','survey_method','assistance_type','incident_date','mustahik_address','mustahik_name','family_narrative','income_narrative','request_narrative','survey_conclusion','survey_photos.front_house','survey_photos.interior','survey_photos.interview','survey_photos.had_kifayah','had_kifayah.house_index','had_kifayah.asset_index','had_kifayah.income_index','had_kifayah.spiritual.shalat','had_kifayah.spiritual.puasa','had_kifayah.spiritual.zakat_infaq','had_kifayah.spiritual.family_environment','had_kifayah.overall_percentage','had_kifayah.priority']}),
  mpzis: Object.freeze({code:'F-BPP/06', fields:['form_number','mpzis_date','program_classification','purpose','asnaf','fund_source','recipient_type','recipient_name','marital_status','beneficiary_count','total_amount','address_snapshot'], approvals:['proposed','examined','ashnaf_verified','responsible_acknowledged','approved'], approval_labels:['Relawan BPP','Kabid II','Kepala SAI','Wakil Ketua II','Ketua BAZNAS Kota Tangerang']}),
  ppd: Object.freeze({code:'F-PKP/03', fields:['form_number','transaction_number','requester_name','requester_role','amount','purpose','fund_source','payment_type','bank_name','rab_lines.register_number','rab_lines.description','rab_lines.amount','amount_in_words','copies'], approvals:['staff_bpp','kabid_bpp','wakil_ii','kabag_pkp','plh_wakil_iii','ketua'], approval_labels:['Staff BPP','Kabid BPP','Wkl. II','Kabag PKP','Plh. Wkl. III','Ketua'], copies:3}),
});
