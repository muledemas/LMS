import * as fs   from 'fs';
import * as path from 'path';
import { Client } from 'pg';
import bcrypt from 'bcryptjs';

const BACKEND_URL  = 'http://localhost:3001';
const FRONTEND_URL = 'http://localhost:3000';
const AUTH_DIR     = path.join(__dirname, '.auth');
const TEST_PASS    = 'E2eTestPass#2025';
const TEST_EMAILS  = [
  'e2e-employee@test.lms',
  'e2e-manager@test.lms',
  'e2e-hradmin@test.lms',
];

export default async function globalSetup() {
  const db = new Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();

  // --- Clean stale data from previous runs ---------------------------------
  const { rows: stale } = await db.query<{ id: string }>(
    'SELECT id FROM employees WHERE email = ANY($1)',
    [TEST_EMAILS],
  );
  const staleIds = stale.map(r => r.id);
  if (staleIds.length > 0) {
    await db.query('DELETE FROM audit_logs         WHERE actor_id     = ANY($1)', [staleIds]);
    await db.query('DELETE FROM notifications      WHERE recipient_id = ANY($1)', [staleIds]);
    await db.query('DELETE FROM leave_transactions WHERE employee_id  = ANY($1)', [staleIds]);
    await db.query(
      'DELETE FROM leave_requests WHERE employee_id = ANY($1) OR manager_id = ANY($1) OR skip_level_id = ANY($1)',
      [staleIds],
    );
    await db.query('DELETE FROM leave_balances WHERE employee_id = ANY($1)', [staleIds]);
    await db.query('DELETE FROM employees      WHERE email       = ANY($1)', [TEST_EMAILS]);
  }

  // --- Seed test employees --------------------------------------------------
  const hash = await bcrypt.hash(TEST_PASS, 10);

  const { rows: [hradmin] } = await db.query<{ id: string }>(
    `INSERT INTO employees (email, name, role, password_hash)
     VALUES ($1, 'E2E HR Admin', 'HRAdmin', $2) RETURNING id`,
    ['e2e-hradmin@test.lms', hash],
  );

  const { rows: [manager] } = await db.query<{ id: string }>(
    `INSERT INTO employees (email, name, role, password_hash, manager_id, skip_level_id)
     VALUES ($1, 'E2E Manager', 'Manager', $2, $3, $3) RETURNING id`,
    ['e2e-manager@test.lms', hash, hradmin.id],
  );

  const { rows: [employee] } = await db.query<{ id: string }>(
    `INSERT INTO employees (email, name, role, password_hash, manager_id, skip_level_id)
     VALUES ($1, 'E2E Employee', 'Employee', $2, $3, $4) RETURNING id`,
    ['e2e-employee@test.lms', hash, manager.id, hradmin.id],
  );

  // --- Seed 20 days of Annual leave for employee ---------------------------
  await db.query(
    `INSERT INTO leave_balances (employee_id, leave_type, available, used)
     VALUES ($1, 'Annual', 20, 0)`,
    [employee.id],
  );

  await db.end();

  // --- Obtain JWT tokens via login API -------------------------------------
  fs.mkdirSync(AUTH_DIR, { recursive: true });

  const roles: Array<{ file: string; email: string }> = [
    { file: 'employee.json', email: 'e2e-employee@test.lms' },
    { file: 'manager.json',  email: 'e2e-manager@test.lms'  },
    { file: 'hradmin.json',  email: 'e2e-hradmin@test.lms'  },
  ];

  for (const { file, email } of roles) {
    const res = await fetch(`${BACKEND_URL}/api/auth/login`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ email, password: TEST_PASS }),
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Login failed for ${email} (${res.status}): ${body}`);
    }
    const { token } = await res.json() as { token: string };

    // Playwright storageState format — sets localStorage on the frontend origin
    const state = {
      cookies: [],
      origins: [{
        origin: FRONTEND_URL,
        localStorage: [{ name: 'token', value: token }],
      }],
    };
    fs.writeFileSync(path.join(AUTH_DIR, file), JSON.stringify(state, null, 2));
  }

  console.log('[e2e] global-setup complete — 3 test users seeded, auth states saved');
}
