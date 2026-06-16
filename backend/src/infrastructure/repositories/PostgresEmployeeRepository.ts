import { db } from '@infrastructure/database/client';
import { Employee, EmployeeRepository, Role } from '@application/ports/EmployeeRepository';

function rowToEmployee(row: Record<string, unknown>): Employee {
  return {
    id:           row.id as string,
    email:        row.email as string,
    name:         row.name as string,
    role:         row.role as Role,
    managerId:    row.manager_id as string | null,
    skipLevelId:  row.skip_level_id as string | null,
    passwordHash: row.password_hash as string,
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
}
