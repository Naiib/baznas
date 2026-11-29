-- Keep upgraded legacy databases aligned with the canonical fresh schema.
-- Existing capability values are preserved; older rows receive the empty set.
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS capabilities JSONB NOT NULL DEFAULT '[]'::jsonb;
