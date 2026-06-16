-- up
CREATE TABLE IF NOT EXISTS employees (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT        NOT NULL UNIQUE,
  name          TEXT        NOT NULL,
  role          TEXT        NOT NULL CHECK (role IN ('Employee','Manager','HRAdmin','SuperAdmin')),
  password_hash TEXT        NOT NULL,
  manager_id    UUID        REFERENCES employees(id),
  skip_level_id UUID        REFERENCES employees(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_employees_email      ON employees(email);
CREATE INDEX IF NOT EXISTS idx_employees_manager_id ON employees(manager_id);

-- down (run manually to revert)
-- DROP TABLE IF EXISTS employees;
