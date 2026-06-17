-- up
CREATE TABLE IF NOT EXISTS leave_type_configs (
  id                       UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  leave_type               TEXT        NOT NULL UNIQUE,
  default_entitlement_days NUMERIC(6,2) NOT NULL CHECK (default_entitlement_days >= 0),
  max_balance              NUMERIC(6,2) NULL,
  active                   BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_leave_type_configs_leave_type ON leave_type_configs (leave_type);

-- down: DROP TABLE IF EXISTS leave_type_configs;
