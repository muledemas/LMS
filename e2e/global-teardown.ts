import * as fs   from 'fs';
import * as path from 'path';
import { Client } from 'pg';

const AUTH_DIR    = path.join(__dirname, '.auth');
const TEST_EMAILS = [
  'e2e-employee@test.lms',
  'e2e-manager@test.lms',
  'e2e-hradmin@test.lms',
];

export default async function globalTeardown() {
  const db = new Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();

  const { rows } = await db.query<{ id: string }>(
    'SELECT id FROM employees WHERE email = ANY($1)',
    [TEST_EMAILS],
  );
  const ids = rows.map(r => r.id);

  if (ids.length > 0) {
    await db.query('DELETE FROM audit_logs         WHERE actor_id    = ANY($1)', [ids]);
    await db.query('DELETE FROM notifications      WHERE recipient_id = ANY($1)', [ids]);
    await db.query('DELETE FROM leave_transactions WHERE employee_id = ANY($1)', [ids]);
    await db.query(
      'DELETE FROM leave_requests WHERE employee_id = ANY($1) OR manager_id = ANY($1) OR skip_level_id = ANY($1)',
      [ids],
    );
    await db.query('DELETE FROM leave_balances WHERE employee_id = ANY($1)', [ids]);
    await db.query('DELETE FROM employees      WHERE email       = ANY($1)', [TEST_EMAILS]);
  }

  await db.end();

  if (fs.existsSync(AUTH_DIR)) {
    fs.rmSync(AUTH_DIR, { recursive: true, force: true });
  }

  console.log('[e2e] global-teardown complete — test data removed');
}
