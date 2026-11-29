ALTER TABLE mustahik
  ADD COLUMN IF NOT EXISTS applicant_type VARCHAR(20),
  ADD COLUMN IF NOT EXISTS applicant_name VARCHAR(255),
  ADD COLUMN IF NOT EXISTS applicant_phone VARCHAR(50),
  ADD COLUMN IF NOT EXISTS has_previous_application BOOLEAN,
  ADD COLUMN IF NOT EXISTS previous_application_year INTEGER,
  ADD COLUMN IF NOT EXISTS desil_score INTEGER,
  ADD COLUMN IF NOT EXISTS beneficiary_nik VARCHAR(16),
  ADD COLUMN IF NOT EXISTS beneficiary_kk VARCHAR(16),
  ADD COLUMN IF NOT EXISTS sub_program VARCHAR(255),
  ADD COLUMN IF NOT EXISTS income_notes TEXT,
  ADD COLUMN IF NOT EXISTS economic_condition_description TEXT,
  ADD COLUMN IF NOT EXISTS debt_or_need_amount NUMERIC,
  ADD COLUMN IF NOT EXISTS beneficiary_phone VARCHAR(50),
  ADD COLUMN IF NOT EXISTS electricity_power VARCHAR(20),
  ADD COLUMN IF NOT EXISTS bank_recipient_type VARCHAR(50),
  ADD COLUMN IF NOT EXISTS bank_account VARCHAR(100),
  ADD COLUMN IF NOT EXISTS registration_code VARCHAR(40),
  ADD COLUMN IF NOT EXISTS phone_verification_status VARCHAR(20) NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS phone_verified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS field_assessment_status VARCHAR(20) NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS field_assessed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS had_kifayah_status VARCHAR(20) NOT NULL DEFAULT 'pending';

ALTER TABLE mustahik DROP CONSTRAINT IF EXISTS mustahik_applicant_type_check;
ALTER TABLE mustahik ADD CONSTRAINT mustahik_applicant_type_check
  CHECK (applicant_type IS NULL OR applicant_type IN ('Individu','Lembaga'));
ALTER TABLE mustahik DROP CONSTRAINT IF EXISTS mustahik_registration_code_check;
ALTER TABLE mustahik ADD CONSTRAINT mustahik_registration_code_check
  CHECK (registration_code IS NULL OR registration_code ~ '^BAZ\.KT-2-PK-[0-9]{6}-[0-9]{4}$');
ALTER TABLE mustahik DROP CONSTRAINT IF EXISTS mustahik_previous_year_check;
ALTER TABLE mustahik ADD CONSTRAINT mustahik_previous_year_check
  CHECK (previous_application_year IS NULL OR previous_application_year BETWEEN 1900 AND 2200);
ALTER TABLE mustahik DROP CONSTRAINT IF EXISTS mustahik_desil_score_check;
ALTER TABLE mustahik ADD CONSTRAINT mustahik_desil_score_check
  CHECK (desil_score IS NULL OR desil_score BETWEEN 1 AND 10);
ALTER TABLE mustahik DROP CONSTRAINT IF EXISTS mustahik_verification_status_check;
ALTER TABLE mustahik ADD CONSTRAINT mustahik_verification_status_check CHECK (
  phone_verification_status IN ('pending','verified','failed') AND
  field_assessment_status IN ('pending','completed','not_required') AND
  had_kifayah_status IN ('pending','completed','not_required')
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_mustahik_registration_code ON mustahik(registration_code) WHERE registration_code IS NOT NULL;
