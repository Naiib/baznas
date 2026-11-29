import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { bootstrapSecrets } from './secrets.js';
import { getDb, MUSTAHIK_COLUMNS } from './db.js';
import { generateMustahikSeed } from './seed_data.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });
bootstrapSecrets();

export async function runDemoSeeding(force = false) {
  process.env.ALLOW_DEMO_SEED = 'true';
  const db = await getDb();
  console.log('--- Starting BAZNAS Kota Tangerang Demo Dataset Seeding ---');

  // 1. Update any existing records having MST- format to BAZ.KT-2-PK-261011-XXXX
  console.log('1. Normalizing existing registration codes to BAZ.KT-2-PK-...');
  const existingRows = await db.all('SELECT id, file_no, registration_code FROM mustahik');
  for (const r of existingRows) {
    let reg = r.registration_code;
    let fileNo = r.file_no;
    let needsUpdate = false;

    if (!reg || reg.startsWith('MST-')) {
      const seq = String(r.id).padStart(4, '0');
      reg = `BAZ.KT-2-PK-261011-${seq}`;
      needsUpdate = true;
    }
    if (!fileNo || fileNo.startsWith('MST-')) {
      fileNo = reg;
      needsUpdate = true;
    }
    if (needsUpdate) {
      await db.run('UPDATE mustahik SET file_no = $1, registration_code = $2 WHERE id = $3', [fileNo, reg, r.id]);
    }
  }

  // 2. Check total mustahik count
  const countRes = await db.get('SELECT COUNT(*) as total FROM mustahik');
  const currentTotal = parseInt(countRes?.total || 0, 10);
  console.log(`Current mustahik record count: ${currentTotal}`);

  if (currentTotal < 50 || force) {
    console.log('Seeding comprehensive 218 Kota Tangerang Mustahik records across all 5 stages and 13 kecamatan...');

    if (force) {
      console.log('Force mode active: clearing previous demo records...');
      await db.run('DELETE FROM wa_logs');
      await db.run('DELETE FROM activity_logs');
      await db.run('DELETE FROM documents');
      await db.run('DELETE FROM ppd');
      await db.run('DELETE FROM mpzis');
      await db.run('DELETE FROM assessments');
      await db.run('DELETE FROM applications');
      await db.run('DELETE FROM mustahik');
    }

    const mustahikSeed = generateMustahikSeed();
    let inserted = 0;

    // Ensure Siti Aminah does not collide with 0001
    await db.run("UPDATE mustahik SET file_no = 'BAZ.KT-2-PK-261011-0272' WHERE id = 272 AND file_no = 'BAZ.KT-2-PK-261011-0001'");

    const existingFileNos = new Set((await db.all('SELECT file_no FROM mustahik')).map(r => r.file_no));
    const existingNiks = new Set((await db.all('SELECT nik FROM mustahik')).map(r => r.nik));

    for (let i = 0; i < mustahikSeed.length; i++) {
      const m = mustahikSeed[i];
      let seq = i + 1;
      let fileNo = `BAZ.KT-2-PK-261011-${String(seq).padStart(4, '0')}`;
      while (existingFileNos.has(fileNo)) {
        seq += 1000;
        fileNo = `BAZ.KT-2-PK-261011-${String(seq).padStart(4, '0')}`;
      }
      existingFileNos.add(fileNo);
      m.file_no = fileNo;
      m.registration_code = fileNo;

      if (existingNiks.has(m.nik)) {
        m.nik = `${m.nik.slice(0, 12)}${String(seq).padStart(4, '0')}`;
      }
      existingNiks.add(m.nik);

      const allowedCols = MUSTAHIK_COLUMNS.map(c => c.name).filter(n => n !== 'id' && n !== 'created_at' && n !== 'updated_at');
      const cols = [];
      const placeholders = [];
      const values = [];

      for (const col of allowedCols) {
        if (m[col] !== undefined) {
          cols.push(col);
          values.push(m[col]);
          placeholders.push(`$${values.length}`);
        }
      }

      const res = await db.run(
        `INSERT INTO mustahik (${cols.join(', ')}) VALUES (${placeholders.join(', ')}) RETURNING id`,
        values
      );
      const mustahikId = res.lastID;
      inserted++;

      // Create application
      await db.run(
        `INSERT INTO applications (mustahik_id, application_number, program, request_title, status, applied_at)
         VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP) RETURNING id`,
        [mustahikId, m.file_no, m.program, m.request_title, m.status]
      );

      // Create assessment if surveyed
      if (m.survey_date) {
        await db.run(
          `INSERT INTO assessments (
            mustahik_id, surveyor_name, surveyor_phone, survey_date, survey_method,
            narrative_family, narrative_income, narrative_conclusion,
            house_index, asset_index, income_index, spiritual_score, overall_score,
            priority, recommendation, notes, revision, status, source
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, 1, 'accepted', 'legacy')
          RETURNING id`,
          [
            mustahikId, m.surveyor_name, m.surveyor_phone, m.survey_date, 'On Location',
            m.survey_notes, `Pendapatan: Rp ${m.monthly_income.toLocaleString('id-ID')}`, m.survey_notes,
            m.house_index, m.asset_index, m.income_index, m.spiritual_score, m.overall_score,
            m.priority, m.survey_recommendation, m.survey_notes
          ]
        );
      }

      // Create MPZIS if approved
      let mpzisId = null;
      if (m.mpzis_date) {
        const mpzisRes = await db.run(
          `INSERT INTO mpzis (
            mustahik_id, form_number, mpzis_date, program_classification, purpose,
            asnaf, fund_source, recipient_name, recipient_type, beneficiary_count, total_amount,
            proposed_by, examined_by, ashnaf_verifier, responsible, approved_by, revision, status, source
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, 1, 'approved', 'legacy')
          RETURNING id`,
          [
            mustahikId, `MPZIS/202608/${String(m.id).padStart(3, '0')}`, m.mpzis_date,
            m.program, m.distribution_purpose, m.asnaf, m.fund_source, m.name,
            'Individu', m.beneficiary_count, m.approved_amount,
            'H. Romli', 'Tim Verifikasi', 'Drs. Danni Budianto Saragih, MCL.', 'KH. M. Aslie Elhusyairy, S.Ag.', 'Pimpinan BAZNAS'
          ]
        );
        mpzisId = mpzisRes.lastID;
      }

      // Create PPD if in PPD or completed
      if (m.ppd_number) {
        await db.run(
          `INSERT INTO ppd (
            mustahik_id, form_number, ppd_number, transaction_number,
            requester_name, requester_role, requester_department,
            amount, amount_in_words, purpose, fund_source, bank_account_info,
            payment_type, disbursement_date, revision, status, source, mpzis_id
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, 1, 'completed', 'legacy', $15)
          RETURNING id`,
          [
            mustahikId, m.ppd_number, m.ppd_number, `TRX-202608-${String(m.id).padStart(4, '0')}`,
            'Subur Amin Mubarok, S.Pd.I.', 'Waka III Keuangan', 'Divisi Keuangan & Akuntansi',
            m.approved_amount, `Terbilang Rp ${m.approved_amount.toLocaleString('id-ID')}`,
            m.distribution_purpose, 'Zakat', `${m.bank_name} - ${m.bank_account} a.n ${m.bank_account_name}`,
            m.payment_method, m.disbursement_date, mpzisId
          ]
        );
      }

      // Create default documents
      const defaultDocs = [
        { doc_type: 'KTP', filename: `ktp_${m.nik}.pdf`, original_name: `KTP_${m.name}.pdf` },
        { doc_type: 'Kartu Keluarga (KK)', filename: `kk_${m.kk_number}.pdf`, original_name: `KK_${m.name}.pdf` },
        { doc_type: 'SKTM', filename: `sktm_${m.id}.pdf`, original_name: `SKTM_${m.kelurahan}.pdf` },
        { doc_type: 'Foto rumah', filename: `rumah_${m.id}.jpg`, original_name: `Foto_Kondisi_Rumah.jpg` }
      ];

      for (const doc of defaultDocs) {
        await db.run(
          `INSERT INTO documents (mustahik_id, doc_type, filename, original_name, file_url)
           VALUES ($1, $2, $3, $4, $5)`,
          [mustahikId, doc.doc_type, doc.filename, doc.original_name, `/uploads/${doc.filename}`]
        );
      }

      // Create initial activity logs
      await db.run(
        `INSERT INTO activity_logs (mustahik_id, actor_name, action_type, title, description, new_status)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          mustahikId, 'Sistem BAZNAS', 'PENDAFTARAN', 'Pengajuan Berkas Diterima',
          `Berkas permohonan bantuan ${m.program} diterima di sistem dengan nomor registrasi ${m.file_no}.`,
          'Diajukan'
        ]
      );

      // Create automated WA log
      await db.run(
        `INSERT INTO wa_logs (mustahik_id, phone, phase, message, wa_url, status, sent_at)
         VALUES ($1, $2, $3, $4, $5, 'sent', CURRENT_TIMESTAMP)`,
        [
          mustahikId, m.phone, m.status,
          `Assalamu'alaikum Bpk/Ibu ${m.name}, permohonan bantuan BAZNAS Kota Tangerang (${m.file_no}) berstatus: ${m.status}. Pantau berkas Anda di portal.agentivesolution.id`,
          `https://wa.me/${m.phone.replace(/[^0-9]/g, '')}`
        ]
      );
    }

    console.log(`Successfully seeded ${inserted} rich Mustahik records with full workflow artifacts.`);
  }

  // Print stage breakdown
  const summary = await db.all('SELECT status, count(*) as count FROM mustahik GROUP BY status ORDER BY count DESC');
  console.log('=== Current Status Distribution in Database ===');
  for (const row of summary) {
    console.log(`  - ${row.status}: ${row.count} berkas`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const force = process.argv.includes('--force');
  runDemoSeeding(force)
    .then(() => {
      console.log('Demo seeding complete.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Demo seeding failed:', err);
      process.exit(1);
    });
}
