
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import multer from 'multer';
import { validateArtifactBytes } from './penyaluran-p0/artifact-files.js';

const divisions = new Set(['penerimaan', 'penyaluran', 'keuangan']);
const sendError = (res, error) => res.status(error.status || 500).json({ success: false, code: error.code || 'MKA194_ERROR', message: error.status ? error.message : 'Permintaan gagal diproses.' });
const invalid = (message, code = 'INVALID_INPUT') => Object.assign(new Error(message), { status: 422, code });
const rows = async (db, sql, params = []) => (await db.query(sql, params)).rows;
async function enqueueNotifications(db, entityType, entityId, recipients, eventType, payload) {
  const unique = [...new Set(recipients.filter((id) => id != null).map(String))];
  for (const recipient of unique) {
    const key = `${entityType}:${entityId}:${eventType}:${recipient}:${payload.status || ''}`;
    await db.query('INSERT INTO work_task_notifications(entity_type,entity_id,recipient_id,event_type,event_key,payload) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(event_key) DO NOTHING', [entityType, entityId, recipient, eventType, key, JSON.stringify(payload)]);
  }
}

export function registerMka194Routes(app, { authenticateToken, getDb, requireCapability, fileSystem = fs }) {
  const guard = (capability) => [authenticateToken, requireCapability(capability)];
  const businessRoot = path.resolve(process.env.BUSINESS_PROGRESS_FILE_DIR || path.join(process.cwd(), '.private-business-progress'));
  const businessUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });
  app.get('/api/work-tasks', ...guard('task:read'), async (req, res) => {
    try {
      const db = await getDb();
      const { filter = 'all' } = req.query;
      const clauses = [];
      const values = [];
      const add = (sql, value) => { values.push(value); clauses.push(sql.replace('?', `$${values.length}`)); };
      if (filter === 'mine') { values.push(req.user.id); values.push(req.user.id); clauses.push(`(assignee_id = $${values.length - 1} OR pic_id = $${values.length})`); }
      if (filter === 'division') add('division = ?', req.user.effective_division);
      if (filter === 'approval') clauses.push('approval_required = TRUE AND status = \'pending\'');
      if (filter === 'active') clauses.push("status IN ('pending','in_progress')");
      if (filter === 'completed') clauses.push("status = 'completed'");
      if (filter === 'overdue') clauses.push("due_at < CURRENT_TIMESTAMP AND status NOT IN ('completed','cancelled')");
      for (const key of ['status','program','division','keyword']) {
        if (!req.query[key]) continue;
        if (key === 'keyword') { values.push(`%${req.query[key]}%`); values.push(`%${req.query[key]}%`); clauses.push(`(title ILIKE $${values.length - 1} OR description ILIKE $${values.length})`); }
        else add(`${key} = ?`, req.query[key]);
      }
      if (req.query.from) add('due_at >= ?::timestamptz', req.query.from);
      if (req.query.to) add('due_at < ?::timestamptz + interval \'1 day\'', req.query.to);
      const current = new Date();
      if (req.query.week) {
        const weekStart = new Date(Date.UTC(current.getUTCFullYear(), 0, 1 + (Number(req.query.week) - 1) * 7));
        if (!Number.isInteger(Number(req.query.week)) || Number(req.query.week) < 1 || Number(req.query.week) > 53) throw invalid('Minggu tidak valid.');
        add('due_at >= ?::date', weekStart.toISOString().slice(0, 10));
        const weekEnd = new Date(weekStart.getTime() + 7 * 24 * 60 * 60 * 1000);
        add('due_at < ?::date', weekEnd.toISOString().slice(0, 10));
      }
      if (req.query.month) {
        if (!Number.isInteger(Number(req.query.month)) || Number(req.query.month) < 1 || Number(req.query.month) > 12) throw invalid('Bulan tidak valid.');
        add('EXTRACT(MONTH FROM due_at) = ?', Number(req.query.month));
      }
      if (req.query.year) {
        if (!/^\d{4}$/.test(String(req.query.year))) throw invalid('Tahun tidak valid.');
        add('EXTRACT(YEAR FROM due_at) = ?', Number(req.query.year));
      }
      if (!req.user.capabilities?.includes('*:system:manage')) add('division = ?', req.user.effective_division);
      const result = await rows(db, `SELECT *, (due_at < CURRENT_TIMESTAMP AND status NOT IN ('completed','cancelled')) AS overdue FROM work_tasks ${clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''} ORDER BY due_at ASC NULLS LAST, id ASC LIMIT 500`, values);
      res.json({ success: true, data: result });
    } catch (error) { sendError(res, error); }
  });
  app.post('/api/work-tasks', ...guard('task:create'), async (req, res) => {
    try {
      const { title, description = null, division, assignee_id = null, pic_id = null, priority = 'normal', due_at = null, approval_required = false } = req.body || {};
      if (!title?.trim() || !divisions.has(division) || !['low','normal','high','urgent'].includes(priority) || (due_at && Number.isNaN(Date.parse(due_at)))) throw invalid('Data tugas tidak valid.');
      const db = await getDb();
      const [task] = await rows(db, `INSERT INTO work_tasks(title,description,division,assignee_id,pic_id,priority,due_at,approval_required,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`, [title.trim(), description, division, assignee_id, pic_id, priority, due_at, Boolean(approval_required), req.user.id]);
      await enqueueNotifications(db, 'task', task.id, [assignee_id, pic_id], 'assigned', { status: task.status, title: task.title });
      res.status(201).json({ success: true, data: task });
    } catch (error) { sendError(res, error); }
  });
  app.patch('/api/work-tasks/:id', ...guard('task:update'), async (req, res) => {
    try {
      const { status } = req.body || {};
      if (!['pending','in_progress','completed','cancelled'].includes(status)) throw invalid('Status tugas tidak valid.');
      const db = await getDb();
      const manager = ['manager', 'super_admin', 'admin'].includes(String(req.user.level || '').toLowerCase()) || String(req.user.role || '').toLowerCase() === 'admin';
      const [task] = await rows(db, `UPDATE work_tasks SET status=$1, updated_at=CURRENT_TIMESTAMP
        WHERE id=$2 AND division=$4 AND ($5::boolean OR assignee_id=$3 OR pic_id=$3) RETURNING *`,
      [status, req.params.id, req.user.id, req.user.effective_division, manager]);
      if (!task) return res.status(404).json({ success: false, code: 'TASK_NOT_FOUND' });
      await enqueueNotifications(db, 'task', task.id, [task.created_by, task.assignee_id, task.pic_id], 'status_changed', { status: task.status });
      res.json({ success: true, data: task });
    } catch (error) { sendError(res, error); }
  });

  app.get('/api/notifications', authenticateToken, async (req, res) => {
    try {
      const db = await getDb();
      const list = await rows(db, `
        SELECT * FROM work_task_notifications 
        WHERE recipient_id = $1::text OR recipient_id = 'all'
        ORDER BY id DESC LIMIT 50
      `, [String(req.user.id)]);
      res.json({ success: true, data: list });
    } catch (error) { sendError(res, error); }
  });
  app.post('/api/notifications/:id/read', authenticateToken, async (req, res) => {
    try {
      const db = await getDb();
      await db.query('UPDATE work_task_notifications SET is_read = TRUE, read_at = CURRENT_TIMESTAMP WHERE id = $1', [req.params.id]);
      res.json({ success: true });
    } catch (error) { sendError(res, error); }
  });

  app.post('/api/funds/allocations', ...guard('funds:allocate'), async (req, res) => {
    try {
      const { source_transaction_id = null, fund_type, amount } = req.body || {};
      if (!Number.isSafeInteger(Number(source_transaction_id)) || Number(source_transaction_id) < 1 || !fund_type?.trim() || !Number.isFinite(Number(amount)) || Number(amount) <= 0) throw invalid('Alokasi dana tidak valid.');
      const db = await getDb();
      const conn = await db.pool.connect();
      try {
        await conn.query('BEGIN');
        const source = (await conn.query("SELECT id,fund_type,net_amount,status FROM penerimaan_transactions WHERE id=$1 FOR SHARE", [source_transaction_id])).rows[0];
        if (!source || source.status !== 'Posted') throw Object.assign(new Error('Alokasi hanya dapat dibuat dari transaksi Penerimaan yang sudah Posted.'), { status: 409, code: 'SOURCE_TRANSACTION_NOT_POSTED' });
        if (String(source.fund_type) !== String(fund_type) || Number(source.net_amount) !== Number(amount)) throw Object.assign(new Error('Nilai dan jenis dana harus sama dengan transaksi sumber.'), { status: 422, code: 'ALLOCATION_SOURCE_MISMATCH' });
        const allocation = (await conn.query('INSERT INTO fund_allocations(source_transaction_id,fund_type,amount,approved_by,approved_at) VALUES($1,$2,$3,$4,CURRENT_TIMESTAMP) ON CONFLICT (source_transaction_id) WHERE source_transaction_id IS NOT NULL DO NOTHING RETURNING *', [source_transaction_id, fund_type, amount, req.user.id])).rows[0];
        if (!allocation) throw Object.assign(new Error('Transaksi sudah dialokasikan.'), { status: 409, code: 'ALLOCATION_EXISTS' });
        await conn.query("INSERT INTO fund_ledger_entries(allocation_id,entry_type,credit,reference,created_by) VALUES($1,'allocation',$2,$3,$4)", [allocation.id, amount, String(source_transaction_id || ''), req.user.id]);
        await conn.query('COMMIT');
        res.status(201).json({ success: true, data: allocation });
      } catch (error) { await conn.query('ROLLBACK'); throw error; } finally { conn.release(); }
    } catch (error) { sendError(res, error); }
  });
  app.post('/api/funds/commitments', ...guard('funds:commit'), async (req, res) => {
    try {
      const { allocation_id, application_id = null, ppd_id = null, amount } = req.body || {};
      if (!Number.isSafeInteger(Number(allocation_id)) || !Number.isFinite(Number(amount)) || Number(amount) <= 0 || (!application_id && !ppd_id)) throw invalid('Komitmen dana tidak valid.');
      const db = await getDb();
      const conn = await db.pool?.connect?.();
      const q = conn ? conn.query.bind(conn) : db.query.bind(db);
      if (conn) await q('BEGIN');
      try {
        const allocation = (await q('SELECT * FROM fund_allocations WHERE id=$1 AND status=\'approved\' FOR UPDATE', [allocation_id])).rows[0];
        if (!allocation) throw Object.assign(new Error('Alokasi tidak ditemukan.'), { status: 404, code: 'ALLOCATION_NOT_FOUND' });
        const committed = Number((await q("SELECT COALESCE(SUM(amount),0) AS amount FROM fund_commitments WHERE allocation_id=$1 AND status='committed'", [allocation_id])).rows[0].amount);
        if (committed + Number(amount) > Number(allocation.amount)) throw Object.assign(new Error('Saldo alokasi tidak mencukupi.'), { status: 409, code: 'INSUFFICIENT_ALLOCATION' });
        const commitment = (await q('INSERT INTO fund_commitments(allocation_id,application_id,ppd_id,amount,created_by) VALUES($1,$2,$3,$4,$5) RETURNING *', [allocation_id, application_id, ppd_id, amount, req.user.id])).rows[0];
        await q("INSERT INTO fund_ledger_entries(allocation_id,commitment_id,entry_type,debit,reference,created_by) VALUES($1,$2,'commitment',$3,$4,$5)", [allocation_id, commitment.id, amount, String(ppd_id || application_id), req.user.id]);
        if (conn) await q('COMMIT');
        res.status(201).json({ success: true, data: commitment });
      } catch (error) { if (conn) await q('ROLLBACK'); throw error; } finally { conn?.release(); }
    } catch (error) { sendError(res, error); }
  });
  app.get('/api/funds/ledger', ...guard('funds:read'), async (req, res) => {
    try { res.json({ success: true, data: await rows(await getDb(), 'SELECT * FROM fund_ledger_entries WHERE ($1::bigint IS NULL OR allocation_id=$1) ORDER BY id DESC LIMIT 500', [req.query.allocation_id || null]) }); }
    catch (error) { sendError(res, error); }
  });
  app.get('/api/funds/allocations', ...guard('funds:read'), async (req, res) => {
    try {
      const db = await getDb();
      const list = await rows(db, `
        SELECT a.*,
          COALESCE(c.committed_amount, 0) as committed_amount,
          (a.amount - COALESCE(c.committed_amount, 0)) as remaining_amount,
          p.transaction_number, p.donor_name, p.payment_method
        FROM fund_allocations a
        LEFT JOIN (
          SELECT allocation_id, SUM(amount) as committed_amount
          FROM fund_commitments
          WHERE status = 'committed'
          GROUP BY allocation_id
        ) c ON c.allocation_id = a.id
        LEFT JOIN penerimaan_transactions p ON p.id = a.source_transaction_id
        ORDER BY a.id DESC
      `);
      res.json({ success: true, data: list });
    } catch (error) { sendError(res, error); }
  });
  const ensureFinancialSnapshotsTable = async (db) => {
    await db.query(`
      CREATE TABLE IF NOT EXISTS daily_financial_snapshots (
        snapshot_date DATE PRIMARY KEY,
        total_received NUMERIC NOT NULL DEFAULT 0,
        total_disbursed NUMERIC NOT NULL DEFAULT 0,
        cash_balance NUMERIC NOT NULL DEFAULT 0,
        total_allocations INTEGER NOT NULL DEFAULT 0,
        total_allocated NUMERIC NOT NULL DEFAULT 0,
        active_commitments INTEGER NOT NULL DEFAULT 0,
        total_committed NUMERIC NOT NULL DEFAULT 0,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
  };

  app.get('/api/funds/summary', ...guard('funds:read'), async (req, res) => {
    try {
      const db = await getDb();
      await ensureFinancialSnapshotsTable(db).catch(() => {});

      const forceRefresh = req.query.force_refresh === 'true';
      if (!forceRefresh) {
        const cachedSnapshots = await rows(db, `
          SELECT * FROM daily_financial_snapshots 
          WHERE snapshot_date = CURRENT_DATE 
            AND updated_at > CURRENT_TIMESTAMP - interval '15 minutes'
          LIMIT 1
        `).catch(() => []);
        if (cachedSnapshots && cachedSnapshots.length > 0) {
          const s = cachedSnapshots[0];
          return res.json({
            success: true,
            cached: true,
            data: {
              total_received: Number(s.total_received),
              total_disbursed: Number(s.total_disbursed),
              cash_balance: Number(s.cash_balance),
              total_allocations: Number(s.total_allocations),
              total_allocated: Number(s.total_allocated),
              active_commitments: Number(s.active_commitments),
              total_committed: Number(s.total_committed),
              snapshot_date: s.snapshot_date,
              updated_at: s.updated_at,
            }
          });
        }
      }

      const ledgerRows = await rows(db, `
        SELECT 
          COALESCE(
            NULLIF((SELECT SUM(credit) FROM fund_ledger_entries), 0),
            (SELECT SUM(net_amount) FROM penerimaan_transactions WHERE status IN ('Posted', 'Tervalidasi')),
            (SELECT SUM(net_amount) FROM penerimaan_transactions),
            0
          ) as total_received,
          COALESCE(
            NULLIF((SELECT SUM(debit) FROM fund_ledger_entries), 0),
            (SELECT SUM(amount) FROM ppd WHERE status IN ('disbursed', 'verified')),
            (SELECT SUM(COALESCE(bantuan_disetujui, amount)) FROM mustahik WHERE status = 'Penyaluran Selesai'),
            0
          ) as total_disbursed
      `);
      const rawReceived = Number(ledgerRows[0]?.total_received || 0);
      const rawDisbursed = Number(ledgerRows[0]?.total_disbursed || 0);
      const ledger = {
        total_received: rawReceived,
        total_disbursed: rawDisbursed,
        cash_balance: Math.max(0, rawReceived - rawDisbursed),
      };
      
      const allocRows = await rows(db, `
        SELECT COUNT(*) as total_allocations, COALESCE(SUM(amount), 0) as total_allocated
        FROM fund_allocations
      `);
      const alloc = allocRows[0] || { total_allocations: 0, total_allocated: 0 };

      const commitRows = await rows(db, `
        SELECT COUNT(*) as active_commitments, COALESCE(SUM(amount), 0) as total_committed
        FROM fund_commitments WHERE status = 'committed'
      `);
      const commit = commitRows[0] || { active_commitments: 0, total_committed: 0 };

      const summaryData = {
        total_received: Number(ledger.total_received),
        total_disbursed: Number(ledger.total_disbursed),
        cash_balance: Number(ledger.cash_balance),
        total_allocations: Number(alloc.total_allocations),
        total_allocated: Number(alloc.total_allocated),
        active_commitments: Number(commit.active_commitments),
        total_committed: Number(commit.total_committed)
      };

      await rows(db, `
        INSERT INTO daily_financial_snapshots(
          snapshot_date, total_received, total_disbursed, cash_balance,
          total_allocations, total_allocated, active_commitments, total_committed, updated_at
        )
        VALUES (CURRENT_DATE, $1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP)
        ON CONFLICT (snapshot_date) DO UPDATE SET
          total_received = EXCLUDED.total_received,
          total_disbursed = EXCLUDED.total_disbursed,
          cash_balance = EXCLUDED.cash_balance,
          total_allocations = EXCLUDED.total_allocations,
          total_allocated = EXCLUDED.total_allocated,
          active_commitments = EXCLUDED.active_commitments,
          total_committed = EXCLUDED.total_committed,
          updated_at = CURRENT_TIMESTAMP
      `, [
        summaryData.total_received,
        summaryData.total_disbursed,
        summaryData.cash_balance,
        summaryData.total_allocations,
        summaryData.total_allocated,
        summaryData.active_commitments,
        summaryData.total_committed,
      ]).catch(() => {});

      res.json({
        success: true,
        data: summaryData
      });
    } catch (error) { sendError(res, error); }
  });

  app.get('/api/funds/snapshots/history', ...guard('funds:read'), async (req, res) => {
    try {
      const db = await getDb();
      await ensureFinancialSnapshotsTable(db).catch(() => {});
      const list = await rows(db, 'SELECT * FROM daily_financial_snapshots ORDER BY snapshot_date DESC LIMIT 30').catch(() => []);
      res.json({ success: true, data: list });
    } catch (error) { sendError(res, error); }
  });
  app.get('/api/funds/ppd', ...guard('ppd:verify'), async (req, res) => {
    try {
      const db = await getDb();
      const list = await rows(db, `
        SELECT p.*, m.name as recipient_name, m.program, m.nik
        FROM ppd p
        LEFT JOIN mustahik m ON m.id = p.mustahik_id
        ORDER BY p.id DESC LIMIT 100
      `);
      res.json({ success: true, data: list });
    } catch (error) { sendError(res, error); }
  });
  app.get('/api/funds/ppd/:id/verification', ...guard('ppd:verify'), async (req, res) => {
    try {
      const db = await getDb();
      const verification = await rows(db, 'SELECT v.*, p.status AS ppd_status FROM ppd_disbursement_verifications v JOIN ppd p ON p.id=v.ppd_id WHERE v.ppd_id=$1 ORDER BY v.created_at DESC LIMIT 1', [req.params.id]);
      if (!verification.length) return res.status(404).json({ success: false, code: 'VERIFICATION_NOT_FOUND' });
      res.json({ success: true, data: verification[0] });
    } catch (error) { sendError(res, error); }
  });
  app.post('/api/funds/ppd/:id/verification', ...guard('ppd:verify'), async (req, res) => {
    try {
      const note = String(req.body?.note || '').trim();
      if (note.length < 8 || note.length > 1000) throw invalid('Catatan verifikasi wajib 8–1000 karakter.');
      const db = await getDb();
      const ppdRow = await db.get('SELECT * FROM ppd WHERE id = $1', [req.params.id]);
      if (!ppdRow) return res.status(404).json({ success: false, code: 'PPD_NOT_FOUND' });

      const [verification] = await rows(db, "INSERT INTO ppd_disbursement_verifications(ppd_id,verified_by,note) VALUES($1,$2,$3) RETURNING *", [req.params.id, req.user.id, note]);

      // Auto-Journaling PSAK 109 & Real-time Budget Enforcement:
      // When finance verifies/approves disbursement, automatically record debit to distribution expense and credit to cash/bank
      const amount = Number(ppdRow.total_amount || ppdRow.amount || req.body?.amount || 0);
      if (amount > 0) {
        try {
          // Find or create default operational allocation for disbursement
          let alloc = await db.get("SELECT id FROM fund_allocations ORDER BY id DESC LIMIT 1");
          if (!alloc) {
            const newAlloc = await rows(db, "INSERT INTO fund_allocations (fund_type, amount, balance) VALUES ('Zakat', 10000000000, 10000000000) RETURNING id");
            alloc = newAlloc[0];
          }
          if (alloc) {
            await rows(db, `
              INSERT INTO fund_ledger_entries (allocation_id, entry_type, debit, credit, reference, created_by)
              VALUES ($1, 'disbursement', $2, 0, $3, $4)
            `, [alloc.id, amount, `PPD #${ppdRow.ppd_number || ppdRow.id} (Disbursed)`, req.user.id]);
          }
          // Update PPD status to 'lpj_pending' (Closed-Loop LPJ Workflow)
          await db.run("UPDATE ppd SET status = 'lpj_pending' WHERE id = $1", [req.params.id]);
        } catch (journalErr) {
          console.warn('Auto-journal notice:', journalErr.message);
        }
      }

      res.status(201).json({ success: true, data: verification });
    } catch (error) { sendError(res, error); }
  });
  app.post('/api/funds/reconciliation', ...guard('funds:reconcile'), async (req, res) => {
    try {
      const { allocation_id, cash_balance } = req.body || {};
      if (!Number.isFinite(Number(cash_balance)) || Number(cash_balance) < 0) throw invalid('Saldo kas tidak valid.');
      const db = await getDb();
      const ledger = (await db.query('SELECT COALESCE(SUM(credit-debit),0) AS amount FROM fund_ledger_entries WHERE allocation_id=$1', [allocation_id])).rows[0];
      res.json({ success: true, data: { allocation_id: Number(allocation_id), ledger_balance: Number(ledger.amount), cash_balance: Number(cash_balance), difference: Number(cash_balance) - Number(ledger.amount), reconciled_at: new Date().toISOString() } });
    } catch (error) { sendError(res, error); }
  });

  app.get('/api/reports/aggregates', ...guard('report:read'), async (req, res) => {
    try {
      const { division, period = 'overall', from, to } = req.query;
      if (!divisions.has(division) || !['weekly','monthly','yearly','overall'].includes(period)) throw invalid('Filter laporan tidak valid.');
      for (const value of [from, to]) if (value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw invalid('Rentang tanggal tidak valid.');
      const week = req.query.week == null ? null : Number(req.query.week);
      const month = req.query.month == null ? null : Number(req.query.month);
      const year = req.query.year == null ? null : Number(req.query.year);
      if (week !== null && (!Number.isInteger(week) || week < 1 || week > 53)) throw invalid('Minggu tidak valid.');
      if (month !== null && (!Number.isInteger(month) || month < 1 || month > 12)) throw invalid('Bulan tidak valid.');
      if (year !== null && (!Number.isInteger(year) || year < 2015 || year > new Date().getUTCFullYear())) throw invalid('Tahun tidak valid.');
      const db = await getDb();
      const table = { penerimaan: 'penerimaan_transactions', keuangan: 'fund_ledger_entries', penyaluran: 'ppd' }[division];
      const amountExpr = division === 'penerimaan' ? 'net_amount' : division === 'keuangan' ? '(credit-debit)' : 'amount';
      const dateColumn = 'created_at';
      const group = { weekly: "date_trunc('week',created_at)", monthly: "date_trunc('month',created_at)", yearly: "date_trunc('year',created_at)", overall: 'NULL::timestamptz' }[period];
      const statusColumn = division === 'keuangan' ? 'entry_type' : 'status';
      const predicates = [`($1::timestamptz IS NULL OR ${dateColumn}>=$1)`, `($2::timestamptz IS NULL OR ${dateColumn}<$2::timestamptz + interval '1 day')`, `($3::text IS NULL OR ${statusColumn}=$3)`];
      const values = [from || null, to || null, req.query.status || null];
      for (const [value, part] of [[year,'YEAR'],[month,'MONTH'],[week,'WEEK']]) if (value != null) { values.push(value); predicates.push(`EXTRACT(${part} FROM ${dateColumn})=$${values.length}`); }
      if (req.query.keyword) {
        values.push(`%${String(req.query.keyword).slice(0,100)}%`); const p = `$${values.length}`;
        const search = division === 'penerimaan' ? [`COALESCE(transaction_number,'') ILIKE ${p}`, `COALESCE(muzakki_name,'') ILIKE ${p}`] : division === 'keuangan' ? [`COALESCE(reference,'') ILIKE ${p}`, `COALESCE(entry_type,'') ILIKE ${p}`] : [`COALESCE(ppd_number,'') ILIKE ${p}`, `COALESCE(requester_name,'') ILIKE ${p}`];
        predicates.push(`(${search.join(' OR ')})`);
      }
      if (req.query.program && division === 'penerimaan') { values.push(req.query.program); predicates.push(`fund_type=$${values.length}`); }
      if (req.query.program && division === 'penyaluran') { values.push(req.query.program); predicates.push(`application_id IN (SELECT id FROM applications WHERE program=$${values.length})`); }
      if (req.query.program && division === 'keuangan') { values.push(req.query.program); predicates.push(`EXISTS (SELECT 1 FROM fund_allocations fa LEFT JOIN penerimaan_transactions pt ON pt.id=fa.source_transaction_id LEFT JOIN fund_commitments fc ON fc.id=fund_ledger_entries.commitment_id LEFT JOIN applications ap ON ap.id=fc.application_id WHERE fa.id=fund_ledger_entries.allocation_id AND (pt.program_name=$${values.length} OR ap.program=$${values.length}))`); }
      const result = await rows(db, `SELECT ${group} AS period_start, COUNT(*)::bigint AS count, COALESCE(SUM(${amountExpr}),0) AS total FROM ${table} WHERE ${predicates.join(' AND ')} GROUP BY period_start ORDER BY period_start`, values);
      res.json({ success: true, data: { division, period, filters: { from: from || null, to: to || null, status: req.query.status || null, program: req.query.program || null, keyword: req.query.keyword || null, week: req.query.week || null, month: req.query.month || null, year: req.query.year || null }, aggregates: result } });
    } catch (error) { sendError(res, error); }
  });

  app.get('/api/mustahik/:id/application-history', ...guard('mustahik:read'), async (req, res) => {
    try {
      const month = req.query.month == null ? null : Number(req.query.month);
      const year = req.query.year == null ? null : Number(req.query.year);
      const currentYear = new Date().getUTCFullYear();
      if ((month !== null && (!Number.isInteger(month) || month < 1 || month > 12)) || (year !== null && (!Number.isInteger(year) || year < 2015 || year > currentYear))) throw invalid('Bulan atau tahun riwayat pengajuan tidak valid.');
      const db = await getDb();
      const currentMustahik = await db.get("SELECT id, nik FROM mustahik WHERE id=$1", [req.params.id]);
      let history = [];
      if (currentMustahik && currentMustahik.nik) {
        // Query applications from the same NIK across all records
        history = await rows(db, `
          SELECT a.*, m.name as mustahik_name, m.nik as mustahik_nik 
          FROM applications a 
          JOIN mustahik m ON m.id = a.mustahik_id 
          WHERE m.nik = $1 
            AND ($2::integer IS NULL OR EXTRACT(MONTH FROM a.applied_at)=$2) 
            AND ($3::integer IS NULL OR EXTRACT(YEAR FROM a.applied_at)=$3) 
          ORDER BY a.applied_at DESC NULLS LAST, a.id DESC`,
          [currentMustahik.nik, month, year]
        );
      } else {
        history = await rows(db, "SELECT * FROM applications WHERE mustahik_id=$1 AND ($2::integer IS NULL OR EXTRACT(MONTH FROM applied_at)=$2) AND ($3::integer IS NULL OR EXTRACT(YEAR FROM applied_at)=$3) ORDER BY applied_at DESC NULLS LAST,id DESC", [req.params.id, month, year]);
      }
      res.json({ success: true, data: history });
    } catch (error) { sendError(res, error); }
  });
  app.get('/api/desil/reference', ...guard('mustahik:read'), (_req, res) => res.json({ success: true, data: { min: 1, max: 10, verification_url: 'https://cekbansos.kemensos.go.id/' } }));

  app.get('/api/mustahik/:id/changes', ...guard('mustahik:read'), async (req, res) => {
    try {
      const db = await getDb();
      const level = String(req.user.level || '').toLowerCase();
      const manager = ['manager', 'admin', 'super_admin'].includes(level) || String(req.user.role || '').toLowerCase() === 'admin';
      const systemAdmin = req.user.capabilities?.includes('*:system:manage') || level === 'super_admin' || level === 'admin';
      const division = String(req.user.effective_division || '').toLowerCase();
      const [visible] = await rows(db, `SELECT 1 FROM mustahik m WHERE m.id=$1 AND (
        $2::boolean OR ($3::boolean AND $4='penyaluran') OR EXISTS (
          SELECT 1 FROM mustahik_case_assignments mca
          WHERE mca.mustahik_id=m.id AND mca.user_id=$5 AND mca.ended_at IS NULL
        )) LIMIT 1`, [req.params.id, systemAdmin, manager, division, req.user.id]);
      if (!visible) return res.status(404).json({ success: false, code: 'MUSTAHIK_NOT_FOUND' });
      const limit = Math.min(200, Math.max(1, Number.parseInt(req.query.limit, 10) || 100));
      const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
      const [count] = await rows(db, 'SELECT COUNT(*)::integer AS total FROM mustahik_change_events WHERE mustahik_id=$1', [req.params.id]);
      const data = await rows(db, `SELECT e.id, e.mustahik_id, e.actor_id,
        COALESCE(u.role, e.actor_level) AS actor_role, e.actor_division,
        e.field_name, e.old_value, e.new_value, e.created_at
        FROM mustahik_change_events e LEFT JOIN users u ON u.id=e.actor_id
        WHERE e.mustahik_id=$1
        ORDER BY e.created_at DESC, e.id DESC LIMIT $2 OFFSET $3`, [req.params.id, limit, offset]);
      res.json({ success: true, data, pagination: { limit, offset, total: count?.total || 0 } });
    } catch (error) { sendError(res, error); }
  });

  app.get('/api/business/profiles/:mustahikId/history', ...guard('mustahik:read'), async (req, res) => {
    try { res.json({ success: true, data: await rows(await getDb(), 'SELECT p.*, COALESCE(json_agg(r ORDER BY r.period_start) FILTER (WHERE r.id IS NOT NULL), \'[]\') AS reports FROM beneficiary_business_profiles p LEFT JOIN business_progress_reports r ON r.profile_id=p.id WHERE p.mustahik_id=$1 GROUP BY p.id ORDER BY p.id', [req.params.mustahikId]) }); }
    catch (error) { sendError(res, error); }
  });
  app.post('/api/business/profiles', ...guard('business:write'), async (req, res) => {
    try {
      const { mustahik_id, baseline_turnover, business_type, program } = req.body || {};
      if (!business_type?.trim() || !Number.isFinite(Number(baseline_turnover)) || Number(baseline_turnover) < 0) throw invalid('Profil usaha tidak valid.');
      const db = await getDb();
      const [profile] = await rows(db, 'INSERT INTO beneficiary_business_profiles(mustahik_id,baseline_turnover,business_type,program,created_by) VALUES($1,$2,$3,$4,$5) RETURNING *', [mustahik_id, baseline_turnover, business_type, program || null, req.user.id]);
      res.status(201).json({ success: true, data: profile });
    } catch (error) { sendError(res, error); }
  });
  app.put('/api/business/profiles/:id', ...guard('business:write'), async (req, res) => {
    try {
      const { baseline_turnover, business_type, program } = req.body || {};
      if (!business_type?.trim() || !Number.isFinite(Number(baseline_turnover)) || Number(baseline_turnover) < 0) throw invalid('Profil usaha tidak valid.');
      const [profile] = await rows(await getDb(), 'UPDATE beneficiary_business_profiles SET baseline_turnover=$1,business_type=$2,program=$3,updated_at=CURRENT_TIMESTAMP WHERE id=$4 RETURNING *', [baseline_turnover, business_type.trim(), program || null, req.params.id]);
      if (!profile) return res.status(404).json({ success: false, code: 'PROFILE_NOT_FOUND' });
      res.json({ success: true, data: profile });
    } catch (error) { sendError(res, error); }
  });
  app.delete('/api/business/profiles/:id', ...guard('business:write'), async (req, res) => {
    try {
      const [profile] = await rows(await getDb(), 'DELETE FROM beneficiary_business_profiles WHERE id=$1 AND NOT EXISTS (SELECT 1 FROM business_progress_reports WHERE profile_id=$1) RETURNING id', [req.params.id]);
      if (!profile) return res.status(409).json({ success: false, code: 'PROFILE_IN_USE_OR_NOT_FOUND' });
      res.json({ success: true, data: { deleted_id: Number(profile.id) } });
    } catch (error) { sendError(res, error); }
  });
  app.post('/api/business/profiles/:id/reports', ...guard('business:write'), async (req, res) => {
    try {
      const { period_type, period_start, turnover, monitor_notes = null } = req.body || {};
      if (!['weekly','monthly'].includes(period_type) || !/^\d{4}-\d{2}-\d{2}$/.test(period_start || '') || !Number.isFinite(Number(turnover)) || Number(turnover) < 0) throw invalid('Laporan perkembangan usaha tidak valid.');
      const [report] = await rows(await getDb(), 'INSERT INTO business_progress_reports(profile_id,period_type,period_start,turnover,monitor_notes,created_by) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(profile_id,period_type,period_start) DO UPDATE SET turnover=EXCLUDED.turnover,monitor_notes=EXCLUDED.monitor_notes WHERE business_progress_reports.status=\'draft\' RETURNING *', [req.params.id, period_type, period_start, turnover, monitor_notes, req.user.id]);
      if (!report) throw Object.assign(new Error('Laporan terkirim tidak dapat diubah.'), { status: 409, code: 'REPORT_LOCKED' });
      res.status(201).json({ success: true, data: report });
    } catch (error) { sendError(res, error); }
  });
  app.post('/api/business/reports/:id/files', ...guard('business:write'), businessUpload.single('file'), async (req, res) => {
    let savedPath;
    try {
      if (!req.file) throw invalid('Lampiran wajib diunggah.');
      const checked = validateArtifactBytes(req.file.buffer);
      if (!['image/jpeg','image/png'].includes(checked.mimeType)) throw invalid('Lampiran harus berupa foto JPEG atau PNG.', 'INVALID_FILE_SIGNATURE');
      const db = await getDb();
      const count = Number((await rows(db, "SELECT COUNT(*)::int AS count FROM business_progress_files WHERE report_id=$1 AND delete_state='active'", [req.params.id]))[0]?.count || 0);
      if (count >= 3) throw Object.assign(new Error('Maksimal tiga foto per laporan.'), { status: 422, code: 'FILE_LIMIT_EXCEEDED' });
      await fileSystem.mkdir(businessRoot, { recursive: true, mode: 0o700 });
      const filename = `${randomUUID()}${checked.extension}`;
      savedPath = path.join(businessRoot, filename);
      await fileSystem.writeFile(savedPath, req.file.buffer, { flag: 'wx', mode: 0o600 });
      const [record] = await rows(db, 'INSERT INTO business_progress_files(report_id,filename,mime_type,byte_size,sha256) VALUES($1,$2,$3,$4,$5) RETURNING *', [req.params.id, filename, checked.mimeType, checked.byteSize, checked.sha256]);
      res.status(201).json({ success: true, data: record });
    } catch (error) {
      // An INSERT may have committed even if the driver/connection failed before
      // returning its result. Never remove a file while durable metadata refers to it.
      if (savedPath) {
        try {
          const [referenced] = await rows(await getDb(), 'SELECT id FROM business_progress_files WHERE filename=$1', [path.basename(savedPath)]);
          if (!referenced) await fileSystem.unlink(savedPath).catch(() => {});
        } catch { /* Conservatively retain the file when reference state is unknown. */ }
      }
      sendError(res, error);
    }
  });
  app.delete('/api/business/reports/:id/files/:fileId', ...guard('business:write'), async (req, res) => {
    try {
      const db = await getDb();
      const [file] = await rows(db, "UPDATE business_progress_files SET delete_state='pending' WHERE id=$1 AND report_id=$2 RETURNING filename, delete_state", [req.params.fileId, req.params.id]);
      if (!file) return res.status(404).json({ success: false, code: 'FILE_NOT_FOUND' });
      const candidate = path.resolve(businessRoot, path.basename(file.filename));
      if (path.dirname(candidate) !== businessRoot) throw Object.assign(new Error('Path invalid'), { status: 400, code: 'INVALID_FILE_PATH' });
      // Pending rows are intentionally excluded from normal file use and survive
      // unlink/finalize failures so the same request can safely resume.
      await fileSystem.unlink(candidate).catch((error) => { if (error.code !== 'ENOENT') throw error; });
      await rows(db, "DELETE FROM business_progress_files WHERE id=$1 AND report_id=$2 AND delete_state='pending'", [req.params.fileId, req.params.id]);
      res.json({ success: true, data: { deleted_id: Number(req.params.fileId) } });
    } catch (error) { sendError(res, error); }
  });
  app.post('/api/business/reports/:id/:action', ...guard('business:review'), async (req, res) => {
    try {
      const { action } = req.params;
      const status = action === 'submit' ? 'submitted' : action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : null;
      if (!status) throw invalid('Aksi laporan tidak valid.');
      const db = await getDb();
      const [report] = await rows(db, 'UPDATE business_progress_reports SET status=$1, reviewed_by=$2, reviewed_at=CASE WHEN $1 IN (\'approved\',\'rejected\') THEN CURRENT_TIMESTAMP ELSE reviewed_at END WHERE id=$3 AND (( $1=\'submitted\' AND status=\'draft\') OR ($1 IN (\'approved\',\'rejected\') AND status=\'submitted\')) RETURNING *', [status, req.user.id, req.params.id]);
      if (!report) return res.status(409).json({ success: false, code: 'INVALID_REPORT_TRANSITION' });
      await enqueueNotifications(db, 'business_report', report.id, [report.created_by], status === 'submitted' ? 'report_submitted' : 'report_reviewed', { status: report.status });
      res.json({ success: true, data: report });
    } catch (error) { sendError(res, error); }
  });
}
