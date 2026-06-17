-- up
ALTER TABLE employees
  ADD COLUMN IF NOT EXISTS external_id TEXT NULL UNIQUE;

CREATE INDEX IF NOT EXISTS idx_employees_external_id ON employees (external_id);

-- down:
-- ALTER TABLE employees DROP COLUMN IF EXISTS external_id;
