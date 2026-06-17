-- up
ALTER TABLE employees
  ADD COLUMN IF NOT EXISTS department     TEXT NULL,
  ADD COLUMN IF NOT EXISTS grade          TEXT NULL,
  ADD COLUMN IF NOT EXISTS region         TEXT NULL,
  ADD COLUMN IF NOT EXISTS contract_type  TEXT NULL;

CREATE INDEX IF NOT EXISTS idx_employees_department    ON employees (department);
CREATE INDEX IF NOT EXISTS idx_employees_grade         ON employees (grade);
CREATE INDEX IF NOT EXISTS idx_employees_region        ON employees (region);
CREATE INDEX IF NOT EXISTS idx_employees_contract_type ON employees (contract_type);

-- down:
-- ALTER TABLE employees
--   DROP COLUMN IF EXISTS department,
--   DROP COLUMN IF EXISTS grade,
--   DROP COLUMN IF EXISTS region,
--   DROP COLUMN IF EXISTS contract_type;
