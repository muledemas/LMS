-- up
CREATE TABLE IF NOT EXISTS leave_requests (
  id            UUID        PRIMARY KEY,
  employee_id   UUID        NOT NULL REFERENCES employees(id),
  manager_id    UUID        NOT NULL REFERENCES employees(id),
  skip_level_id UUID        NOT NULL REFERENCES employees(id),
  delegate_id   UUID        REFERENCES employees(id),
  type          TEXT        NOT NULL CHECK (type IN ('Annual','Sick','Maternity','Paternity','Unpaid')),
  start_date    DATE        NOT NULL,
  end_date      DATE        NOT NULL,
  working_days  INT         NOT NULL CHECK (working_days > 0),
  status        TEXT        NOT NULL DEFAULT 'Pending'
                            CHECK (status IN ('Pending','Approved','Rejected','Cancelled')),
  note          TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_leave_requests_employee_id ON leave_requests(employee_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_manager_id  ON leave_requests(manager_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_status      ON leave_requests(status);
CREATE INDEX IF NOT EXISTS idx_leave_requests_created_at  ON leave_requests(created_at);

-- down
-- DROP TABLE IF EXISTS leave_requests;
