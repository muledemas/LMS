import { db } from '@infrastructure/database/client';
import { LeaveBalance } from '@domain/entities/LeaveBalance';
import { LeaveType } from '@domain/value-objects/LeaveType';
import { LeaveBalanceRepository } from '@application/ports/LeaveBalanceRepository';

export class PostgresLeaveBalanceRepository implements LeaveBalanceRepository {
  async findByEmployeeAndType(
    employeeId: string,
    leaveType: LeaveType,
  ): Promise<LeaveBalance | null> {
    const { rows } = await db.query(
      'SELECT * FROM leave_balances WHERE employee_id = $1 AND leave_type = $2',
      [employeeId, leaveType],
    );
    if (!rows.length) return null;
    const row = rows[0];
    return new LeaveBalance({
      employeeId: row.employee_id as string,
      leaveType:  row.leave_type as LeaveType,
      available:  row.available as number,
      used:       row.used as number,
    });
  }

  async findAllByEmployee(employeeId: string): Promise<LeaveBalance[]> {
    const { rows } = await db.query(
      'SELECT * FROM leave_balances WHERE employee_id = $1',
      [employeeId],
    );
    return rows.map(row => new LeaveBalance({
      employeeId: row.employee_id as string,
      leaveType:  row.leave_type as LeaveType,
      available:  Number(row.available),
      used:       Number(row.used),
    }));
  }

  async save(balance: LeaveBalance): Promise<void> {
    await db.query(
      `INSERT INTO leave_balances (employee_id, leave_type, available, used)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (employee_id, leave_type) DO UPDATE SET
         available = EXCLUDED.available,
         used      = EXCLUDED.used`,
      [balance.employeeId, balance.leaveType, balance.available, balance.used],
    );
  }
}
