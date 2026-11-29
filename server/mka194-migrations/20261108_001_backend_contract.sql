ALTER TABLE users ADD COLUMN IF NOT EXISTS capabilities JSONB NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS mustahik_change_events (
  id BIGSERIAL PRIMARY KEY,
  mustahik_id INTEGER NOT NULL REFERENCES mustahik(id) ON DELETE RESTRICT,
  field_name TEXT NOT NULL,
  old_value TEXT,
  new_value TEXT,
  actor_id INTEGER REFERENCES users(id) ON DELETE RESTRICT,
  actor_level TEXT,
  actor_division TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_mustahik_change_events_entity ON mustahik_change_events(mustahik_id, created_at DESC);

CREATE TABLE IF NOT EXISTS fund_allocations (
  id BIGSERIAL PRIMARY KEY,
  source_transaction_id BIGINT,
  fund_type TEXT NOT NULL,
  amount NUMERIC(18,2) NOT NULL CHECK (amount > 0),
  status TEXT NOT NULL DEFAULT 'approved' CHECK (status IN ('pending','approved','reversed')),
  approved_by INTEGER REFERENCES users(id),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_fund_allocation_source ON fund_allocations(source_transaction_id) WHERE source_transaction_id IS NOT NULL;
CREATE TABLE IF NOT EXISTS fund_commitments (
  id BIGSERIAL PRIMARY KEY,
  allocation_id BIGINT NOT NULL REFERENCES fund_allocations(id) ON DELETE RESTRICT,
  application_id INTEGER REFERENCES applications(id) ON DELETE RESTRICT,
  ppd_id INTEGER REFERENCES ppd(id) ON DELETE RESTRICT,
  amount NUMERIC(18,2) NOT NULL CHECK (amount > 0),
  status TEXT NOT NULL DEFAULT 'committed' CHECK (status IN ('committed','released','disbursed')),
  created_by INTEGER REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (allocation_id, application_id, ppd_id)
);
CREATE TABLE IF NOT EXISTS fund_ledger_entries (
  id BIGSERIAL PRIMARY KEY,
  allocation_id BIGINT NOT NULL REFERENCES fund_allocations(id) ON DELETE RESTRICT,
  commitment_id BIGINT REFERENCES fund_commitments(id) ON DELETE RESTRICT,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('allocation','commitment','release','disbursement','reconciliation')),
  debit NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (debit >= 0),
  credit NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (credit >= 0),
  reference TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK ((debit > 0 AND credit = 0) OR (credit > 0 AND debit = 0))
);
CREATE TABLE IF NOT EXISTS ppd_disbursement_verifications (
  id BIGSERIAL PRIMARY KEY,
  ppd_id INTEGER NOT NULL REFERENCES ppd(id) ON DELETE RESTRICT,
  verified_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  note TEXT NOT NULL CHECK (length(note) BETWEEN 8 AND 1000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_ppd_disbursement_verifications ON ppd_disbursement_verifications(ppd_id, created_at DESC);

CREATE TABLE IF NOT EXISTS beneficiary_business_profiles (
  id BIGSERIAL PRIMARY KEY,
  mustahik_id INTEGER NOT NULL REFERENCES mustahik(id) ON DELETE RESTRICT,
  baseline_turnover NUMERIC(18,2) NOT NULL CHECK (baseline_turnover >= 0),
  business_type TEXT NOT NULL,
  program TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS business_progress_reports (
  id BIGSERIAL PRIMARY KEY,
  profile_id BIGINT NOT NULL REFERENCES beneficiary_business_profiles(id) ON DELETE RESTRICT,
  period_type TEXT NOT NULL CHECK (period_type IN ('weekly','monthly')),
  period_start DATE NOT NULL,
  turnover NUMERIC(18,2) NOT NULL CHECK (turnover >= 0),
  monitor_notes TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','submitted','approved','rejected')),
  created_by INTEGER REFERENCES users(id),
  reviewed_by INTEGER REFERENCES users(id),
  reported_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at TIMESTAMPTZ,
  UNIQUE(profile_id, period_type, period_start)
);
CREATE TABLE IF NOT EXISTS business_progress_files (
  id BIGSERIAL PRIMARY KEY,
  report_id BIGINT NOT NULL REFERENCES business_progress_reports(id) ON DELETE RESTRICT,
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  byte_size INTEGER NOT NULL CHECK(byte_size BETWEEN 1 AND 5242880),
  sha256 CHAR(64) NOT NULL,
  delete_state TEXT NOT NULL DEFAULT 'active' CHECK (delete_state IN ('active','pending')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE business_progress_files ADD COLUMN IF NOT EXISTS delete_state TEXT NOT NULL DEFAULT 'active';

CREATE TABLE IF NOT EXISTS work_tasks (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  program TEXT,
  division TEXT NOT NULL CHECK (division IN ('penerimaan','penyaluran','keuangan')),
  assignee_id INTEGER REFERENCES users(id) ON DELETE RESTRICT,
  pic_id INTEGER REFERENCES users(id) ON DELETE RESTRICT,
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low','normal','high','urgent')),
  due_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','in_progress','completed','cancelled')),
  approval_required BOOLEAN NOT NULL DEFAULT FALSE,
  created_by INTEGER REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_work_tasks_due ON work_tasks(due_at, status);
CREATE INDEX IF NOT EXISTS idx_work_tasks_division ON work_tasks(division, status, due_at);
CREATE TABLE IF NOT EXISTS work_task_notifications (
  id BIGSERIAL PRIMARY KEY,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('task','business_report')),
  entity_id BIGINT NOT NULL,
  recipient_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  event_type TEXT NOT NULL CHECK (event_type IN ('assigned','status_changed','report_submitted','report_reviewed')),
  event_key TEXT NOT NULL UNIQUE,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
