import { v4 as uuid } from 'uuid';
import { db } from '@infrastructure/database/client';
import { Employee, EmployeeRepository, Role, UpsertFromHRISInput } from '@application/ports/EmployeeRepository';

function rowToEmployee(row: Record<string, unknown>): Employee {
  return {
    id:            row.id as string,
    email:         row.email as string,
    name:          row.name as string,
    role:          row.role as Role,
    managerId:     row.manager_id as string | null,
    skipLevelId:   row.skip_level_id as string | null,
    passwordHash:  row.password_hash as string,
    department:    (row.department as string | null) ?? null,
    grade:         (row.grade as string | null) ?? null,
    region:        (row.region as string | null) ?? null,
    contractType:  (row.contract_type as string | null) ?? null,
    externalId:    (row.external_id as string | null) ?? null,
  };
}

export class PostgresEmployeeRepository implements EmployeeRepository {
  async findById(id: string): Promise<Employee | null> {
    const { rows } = await db.query(
      'SELECT * FROM employees WHERE id = $1',
      [id],
    );
    return rows.length ? rowToEmployee(rows[0]) : null;
  }

  async findByEmail(email: string): Promise<Employee | null> {
    const { rows } = await db.query(
      'SELECT * FROM employees WHERE email = $1',
      [email],
    );
    return rows.length ? rowToEmployee(rows[0]) : null;
  }

  async findAll(): Promise<Employee[]> {
    const { rows } = await db.query('SELECT * FROM employees');
    return rows.map(rowToEmployee);
  }

  async findByManagerId(managerId: string): Promise<Employee[]> {
    const { rows } = await db.query(
      'SELECT * FROM employees WHERE manager_id = $1',
      [managerId],
    );
    return rows.map(rowToEmployee);
  }

  async findByExternalId(externalId: string): Promise<Employee | null> {
    const { rows } = await db.query(
      'SELECT * FROM employees WHERE external_id = $1',
      [externalId],
    );
    return rows.length ? rowToEmployee(rows[0]) : null;
  }

  async upsertFromHRIS(data: UpsertFromHRISInput): Promise<Employee> {
    const { rows } = await db.query(
      `INSERT INTO employees
         (id, email, name, role, password_hash, manager_id, department, grade, region, contract_type, external_id, updated_at)
       VALUES ($1, $2, $3, $4, '', $5, $6, $7, $8, $9, $10, NOW())
       ON CONFLICT (external_id) DO UPDATE SET
         email         = EXCLUDED.email,
         name          = EXCLUDED.name,
         role          = EXCLUDED.role,
         manager_id    = EXCLUDED.manager_id,
         department    = EXCLUDED.department,
         grade         = EXCLUDED.grade,
         region        = EXCLUDED.region,
         contract_type = EXCLUDED.contract_type,
         updated_at    = NOW()
       RETURNING *`,
      [
        uuid(), data.email, data.name, data.role, data.managerId,
        data.department, data.grade, data.region, data.contractType, data.externalId,
      ],
    );
    return rowToEmployee(rows[0]);
  }
}
