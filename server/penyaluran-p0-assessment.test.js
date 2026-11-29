import test from 'node:test';
import assert from 'node:assert/strict';
import { createP0TestDatabase } from './penyaluran-p0-test-helpers.js';
import { createAssessmentDraft, saveAssessmentDraft, submitAssessment, reviewAssessment } from './penyaluran-p0/assessment-service.js';

const actor = { id: 7, name: 'Rina', role: 'penyaluran', level: 'staff', division: 'Penyaluran' };
const reviewer = { id: 8, name: 'Dewi', role: 'penyaluran', level: 'leader', division: 'Penyaluran' };
const fields = {
  husband_in_household: true, husband_name: 'Budi', wife_in_household: false, wife_name: null, child_count: 0,
  house_ownership: 'Milik Sendiri', home_address: ' Jalan Mawar ', address_matches_ktp: true, monthly_rent_amount: null,
  husband_occupation: 'Pedagang', husband_monthly_income: '1000000', wife_occupation: null, wife_monthly_income: null,
  child_occupation: null, child_monthly_support: null, assistance_request: 'Modal usaha', applied_to_baznas_before: false, previous_application_year: null,
};
async function dbWithAssessmentColumns() {
  const db = await createP0TestDatabase();
  await db.run("UPDATE mustahik SET status='Survey',workflow_mode='p0'");
  await db.exec('INSERT INTO applications (mustahik_id) VALUES (1);');
  await db.exec(`ALTER TABLE assessments ADD COLUMN supersedes_id INTEGER, ADD COLUMN template_code TEXT, ADD COLUMN template_version TEXT, ADD COLUMN submitted_at TIMESTAMPTZ, ADD COLUMN reviewed_at TIMESTAMPTZ, ADD COLUMN husband_in_household BOOLEAN, ADD COLUMN husband_name TEXT, ADD COLUMN wife_in_household BOOLEAN, ADD COLUMN wife_name TEXT, ADD COLUMN child_count INTEGER, ADD COLUMN house_ownership TEXT, ADD COLUMN home_address TEXT, ADD COLUMN address_matches_ktp BOOLEAN, ADD COLUMN monthly_rent_amount NUMERIC, ADD COLUMN husband_occupation TEXT, ADD COLUMN husband_monthly_income NUMERIC, ADD COLUMN wife_occupation TEXT, ADD COLUMN wife_monthly_income NUMERIC, ADD COLUMN child_occupation TEXT, ADD COLUMN child_monthly_support NUMERIC, ADD COLUMN assistance_request TEXT, ADD COLUMN applied_to_baznas_before BOOLEAN, ADD COLUMN previous_application_year INTEGER;`);
  return db;
}

test('assessment service module exposes draft creation', () => {
  assert.equal(typeof createAssessmentDraft, 'function');
});

test('one submitted payload creates one row and one immutable snapshot', async (t) => {
  const db = await dbWithAssessmentColumns(); t.after(() => db.close());
  const draft = await createAssessmentDraft({ db, actor }, 1, {}, { idempotency_key: 'draft-1', expected_version: 0 });
  const submitted = await submitAssessment({ db, actor, mustahik_id: 1 }, draft.data.id, fields, { idempotency_key: 'submit-1', expected_version: 0, expected_revision: 1 });
  assert.equal(submitted.data.status, 'submitted');
  assert.equal(Number((await db.get('SELECT COUNT(*) AS count FROM assessments')).count), 1);
  assert.match(submitted.data.snapshot_hash, /^[a-f0-9]{64}$/);
  assert.equal(submitted.data.snapshot_json.source_fields, undefined);
  assert.equal(submitted.data.snapshot_json.home_address, 'Jalan Mawar');
  const decision = await db.get("SELECT note FROM approval_decisions WHERE action='submit'");
  assert.ok(decision.note, 'submit compatibility decision must carry a non-null note');
});

test('return freezes revision and correction creates successor', async (t) => {
  const db = await dbWithAssessmentColumns(); t.after(() => db.close());
  const draft = await createAssessmentDraft({ db, actor }, 1, {}, { idempotency_key: 'draft-2', expected_version: 0 });
  const submitted = await submitAssessment({ db, actor, mustahik_id: 1 }, draft.data.id, fields, { idempotency_key: 'submit-2', expected_version: 0, expected_revision: 1 });
  const returned = await reviewAssessment({ db, actor: reviewer, mustahik_id: 1 }, submitted.data.id, { action: 'return', note: 'Mohon koreksi alamat.' }, { idempotency_key: 'review-2', expected_version: 0, expected_revision: 1, expected_snapshot_hash: submitted.data.snapshot_hash });
  assert.equal(returned.data.status, 'returned');
  const next = await createAssessmentDraft({ db, actor }, 1, { note: 'Koreksi alamat setelah kunjungan ulang.' }, { idempotency_key: 'draft-3', expected_version: 0 });
  assert.deepEqual([next.data.revision, next.data.supersedes_id], [2, submitted.data.id]);
});

test('accept uses a distinct reviewer and advances the case exactly once', async (t) => {
  const db = await dbWithAssessmentColumns(); t.after(() => db.close());
  const draft = await createAssessmentDraft({ db, actor }, 1, {}, { idempotency_key: 'draft-4', expected_version: 0 });
  const submitted = await submitAssessment({ db, actor, mustahik_id: 1 }, draft.data.id, fields, { idempotency_key: 'submit-4', expected_version: 0, expected_revision: 1 });
  const accepted = await reviewAssessment({ db, actor: reviewer, mustahik_id: 1 }, submitted.data.id, { action: 'accept' }, { idempotency_key: 'review-4', expected_version: 0, expected_revision: 1, expected_snapshot_hash: submitted.data.snapshot_hash });
  assert.equal(accepted.data.status, 'accepted');
  const row = await db.get('SELECT status,workflow_version FROM mustahik WHERE id=1');
  assert.deepEqual(row, { status: 'Persetujuan MPZIS', workflow_version: 1 });
  const replay = await reviewAssessment({ db, actor: reviewer, mustahik_id: 1 }, submitted.data.id, { action: 'accept' }, { idempotency_key: 'review-4', expected_version: 0, expected_revision: 1, expected_snapshot_hash: submitted.data.snapshot_hash });
  assert.equal(replay.replayed, true);
  assert.equal(replay.data.status, 'accepted');
  const reviewDecision = await db.get("SELECT note FROM approval_decisions WHERE action='accept'");
  assert.ok(reviewDecision.note, 'accept compatibility decision must carry a non-null note');
});

test('save trims draft fields and rejects forged score fields', async (t) => {
  const db = await dbWithAssessmentColumns(); t.after(() => db.close());
  const draft = await createAssessmentDraft({ db, actor }, 1, {}, { idempotency_key: 'draft-5', expected_version: 0 });
  const saved = await saveAssessmentDraft({ db, actor, mustahik_id: 1 }, draft.data.id, { home_address: '  Jalan Kenanga  ' }, { idempotency_key: 'save-5', expected_version: 0, expected_revision: 1 });
  assert.equal(saved.data.source_fields.home_address, 'Jalan Kenanga');
  await assert.rejects(saveAssessmentDraft({ db, actor, mustahik_id: 1 }, draft.data.id, { overall_score: 9 }, { idempotency_key: 'save-6', expected_version: 0, expected_revision: 1 }), (error) => error.status === 422 && error.field_errors.overall_score === 'FIELD_FORBIDDEN');
});

test('F-BPP/04 payload travels through assessment draft, save, and submitted snapshot', async (t) => {
  const db = await dbWithAssessmentColumns(); t.after(() => db.close());
  const fBpp04 = {
    surveyor_name: 'Petugas Survei', surveyor_phone: '081234567890', survey_day: 'Selasa', survey_date: '2024-02-29',
    survey_method: 'Kunjungan rumah', assistance_type: 'Modal usaha', incident_date: '2026-11-01',
    mustahik_address: 'Jalan Mawar 1', mustahik_name: 'Budi', family_narrative: 'Tinggal bersama keluarga.',
    income_narrative: 'Pendapatan tidak tetap.', request_narrative: 'Memerlukan modal.', survey_conclusion: 'Layak dipertimbangkan.',
    survey_photos: { front_house: 'file-front', interior: 'file-interior', interview: 'file-interview', had_kifayah: 'file-kifayah' },
    had_kifayah: { house_index: 2, asset_index: 3, income_index: 2, spiritual: { shalat: 4, puasa: 4, zakat_infaq: 3, family_environment: 5 }, overall_percentage: 72, priority: 'Prioritas 2' },
  };
  const draft = await createAssessmentDraft({ db, actor }, 1, { f_bpp_04: fBpp04 }, { idempotency_key: 'draft-fbbp04', expected_version: 0 });
  assert.deepEqual(draft.data.source_fields.f_bpp_04, fBpp04);
  const saved = await saveAssessmentDraft({ db, actor, mustahik_id: 1 }, draft.data.id, { ...fields, f_bpp_04: fBpp04 }, { idempotency_key: 'save-fbbp04', expected_version: 0, expected_revision: 1 });
  assert.deepEqual(saved.data.source_fields.f_bpp_04, fBpp04);
  const submitted = await submitAssessment({ db, actor, mustahik_id: 1 }, draft.data.id, fields, { idempotency_key: 'submit-fbbp04', expected_version: 0, expected_revision: 1 });
  assert.deepEqual(submitted.data.snapshot_json.f_bpp_04, fBpp04);
});

test('F-BPP/04 rejects invalid types, ranges, enums, and oversized text/photo references before draft persistence', async (t) => {
  const db = await dbWithAssessmentColumns(); t.after(() => db.close());
  const valid = {
    surveyor_name: 'Petugas Survei', survey_method: 'Kunjungan rumah', family_narrative: 'Kondisi keluarga.',
    survey_photos: { front_house: 'file-front' },
    had_kifayah: { house_index: 2, asset_index: 3, income_index: 2, spiritual: { shalat: 4 }, overall_percentage: 72, priority: 'Prioritas 2' },
  };
  const invalidCases = [
    ['object-valued index', { had_kifayah: { ...valid.had_kifayah, house_index: { score: 2 } } }, 'f_bpp_04.had_kifayah.house_index'],
    ['spiritual outside Likert range', { had_kifayah: { ...valid.had_kifayah, spiritual: { shalat: 99 } } }, 'f_bpp_04.had_kifayah.spiritual.shalat'],
    ['unknown priority', { had_kifayah: { ...valid.had_kifayah, priority: 'Prioritas X' } }, 'f_bpp_04.had_kifayah.priority'],
    ['unknown method', { survey_method: 'Drone' }, 'f_bpp_04.survey_method'],
    ['impossible survey date', { survey_date: '2026-02-31' }, 'f_bpp_04.survey_date'],
    ['non-leap incident date', { incident_date: '2025-02-29' }, 'f_bpp_04.incident_date'],
    ['impossible leap date', { incident_date: '2024-04-31' }, 'f_bpp_04.incident_date'],
    ['oversized narrative', { family_narrative: 'x'.repeat(4001) }, 'f_bpp_04.family_narrative'],
    ['oversized photo reference', { survey_photos: { front_house: `file-${'x'.repeat(512)}` } }, 'f_bpp_04.survey_photos.front_house'],
  ];
  for (const [label, change, field] of invalidCases) {
    const fBpp04 = { ...valid, ...change };
    await assert.rejects(
      createAssessmentDraft({ db, actor }, 1, { f_bpp_04: fBpp04 }, { idempotency_key: `invalid-fbbp04-${label}`, expected_version: 0 }),
      (error) => error.status === 422 && Object.hasOwn(error.field_errors ?? {}, field),
      label,
    );
  }
  assert.equal(Number((await db.get('SELECT COUNT(*) AS count FROM assessments')).count), 0);
});
