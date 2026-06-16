-- up
CREATE TABLE IF NOT EXISTS leave_balances (
  employee_id UUID NOT NULL REFERENCES employees(id),
  leave_type  TEXT NOT NULL CHECK (leave_type IN ('Annual','Sick','Maternity','Paternity','Unpaid')),
  available   INT  NOT NULL DEFAULT 0 CHECK (available >= 0),
  used        INT  NOT NULL DEFAULT 0 CHECK (used >= 0),
  PRIMARY KEY (employee_id, leave_type)
);

-- down
-- DROP TABLE IF EXISTS leave_balances;
