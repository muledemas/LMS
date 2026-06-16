import { db } from '@infrastructure/database/client';
import { LeaveTransaction, TransactionKind } from '@domain/entities/LeaveTransaction';
import { LeaveType } from '@domain/value-objects/LeaveType';
import { LeaveTransactionRepository } from '@application/ports/LeaveTransactionRepository';

function rowToLeaveTransaction(row: Record<string, unknown>): LeaveTransaction {
  return new LeaveTransaction({
    id:          row.id as string,
    employeeId:  row.employee_id as string,
    leaveType:   row.leave_type as LeaveType,
    kind:        row.kind as TransactionKind,
    days:        Number(row.days),
    reason:      row.reason as string,
    referenceId: row.reference_id as string | null,
    createdAt:   new Date(row.created_at as string),
  });
}

export class PostgresLeaveTransactionRepository implements LeaveTransactionRepository {
  async save(transaction: LeaveTransaction): Promise<void> {
    await db.query(
      `INSERT INTO leave_transactions
         (id, employee_id, leave_type, kind, days, reason, reference_id, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        transaction.id, transaction.employeeId, transaction.leaveType,
        transaction.kind, transaction.days, transaction.reason,
        transaction.referenceId, transaction.createdAt,
      ],
    );
  }

  async findByEmployee(employeeId: string): Promise<LeaveTransaction[]> {
    const { rows } = await db.query(
      'SELECT * FROM leave_transactions WHERE employee_id = $1 ORDER BY created_at DESC',
      [employeeId],
    );
    return rows.map(rowToLeaveTransaction);
  }
}
