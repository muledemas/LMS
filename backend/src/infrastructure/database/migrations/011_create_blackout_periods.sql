-- up
CREATE TABLE IF NOT EXISTS blackout_periods (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  leave_type TEXT        NULL,
  start_date DATE        NOT NULL,
  end_date   DATE        NOT NULL CHECK (end_date >= start_date),
  reason     TEXT        NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_blackout_periods_dates      ON blackout_periods (start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_blackout_periods_leave_type ON blackout_periods (leave_type);

-- down: DROP TABLE IF EXISTS blackout_periods;
