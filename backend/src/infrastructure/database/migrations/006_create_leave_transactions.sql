CREATE TABLE IF NOT EXISTS leave_transactions (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id  UUID        NOT NULL REFERENCES employees (id),
  leave_type   TEXT        NOT NULL,
  kind         TEXT        NOT NULL CHECK (kind IN ('credit', 'debit')),
  days         NUMERIC(6,2) NOT NULL CHECK (days > 0),
  reason       TEXT        NOT NULL,
  reference_id TEXT        NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_leave_transactions_employee_id ON leave_transactions (employee_id);
CREATE INDEX IF NOT EXISTS idx_leave_transactions_created_at  ON leave_transactions (created_at);

-- down: DROP TABLE IF EXISTS leave_transactions;
