-- up
ALTER TABLE accrual_policies
  ADD COLUMN IF NOT EXISTS scope_department   TEXT NULL,
  ADD COLUMN IF NOT EXISTS scope_grade        TEXT NULL,
  ADD COLUMN IF NOT EXISTS scope_region       TEXT NULL,
  ADD COLUMN IF NOT EXISTS scope_contract_type TEXT NULL;

-- down:
-- ALTER TABLE accrual_policies
--   DROP COLUMN IF EXISTS scope_department,
--   DROP COLUMN IF EXISTS scope_grade,
--   DROP COLUMN IF EXISTS scope_region,
--   DROP COLUMN IF EXISTS scope_contract_type;
