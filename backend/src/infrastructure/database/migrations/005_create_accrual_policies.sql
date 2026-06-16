CREATE TABLE IF NOT EXISTS accrual_policies (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  leave_type     TEXT        NOT NULL,
  accrual_type   TEXT        NOT NULL CHECK (accrual_type IN ('monthly', 'annual_grant')),
  amount_days    NUMERIC(6,2) NOT NULL CHECK (amount_days > 0),
  carry_over_max NUMERIC(6,2) NULL,
  effective_from TIMESTAMPTZ NOT NULL,
  active         BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_accrual_policies_leave_type ON accrual_policies (leave_type);
CREATE INDEX IF NOT EXISTS idx_accrual_policies_active     ON accrual_policies (active);

-- down: DROP TABLE IF EXISTS accrual_policies;
