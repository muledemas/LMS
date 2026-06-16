import { db } from '@infrastructure/database/client';
import { LeaveRequest } from '@domain/entities/LeaveRequest';
import { LeaveStatus } from '@domain/value-objects/LeaveStatus';
import { LeaveType } from '@domain/value-objects/LeaveType';
import { LeaveRequestRepository } from '@application/ports/LeaveRequestRepository';

function rowToEntity(row: Record<string, unknown>): LeaveRequest {
  return new LeaveRequest({
    id:          row.id as string,
    employeeId:  row.employee_id as string,
    managerId:   row.manager_id as string,
    skipLevelId: row.skip_level_id as string,
    delegateId:  row.delegate_id as string | undefined,
    type:        row.type as LeaveType,
    startDate:   new Date(row.start_date as string),
    endDate:     new Date(row.end_date as string),
    workingDays: row.working_days as number,
    status:      row.status as LeaveStatus,
    note:        row.note as string | undefined,
    createdAt:   new Date(row.created_at as string),
    updatedAt:   new Date(row.updated_at as string),
  });
}

export class PostgresLeaveRequestRepository implements LeaveRequestRepository {
  async save(request: LeaveRequest): Promise<void> {
    await db.query(
      `INSERT INTO leave_requests
         (id, employee_id, manager_id, skip_level_id, delegate_id, type,
          start_date, end_date, working_days, status, note, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       ON CONFLICT (id) DO UPDATE SET
         manager_id    = EXCLUDED.manager_id,
         delegate_id   = EXCLUDED.delegate_id,
         status        = EXCLUDED.status,
         updated_at    = EXCLUDED.updated_at`,
      [
        request.id,
        request.employeeId,
        request.managerId,
        request.skipLevelId,
        request.delegateId ?? null,
        request.type,
        request.startDate,
        request.endDate,
        request.workingDays,
        request.status,
        request.note ?? null,
        request.createdAt,
        request.updatedAt,
      ],
    );
  }

  async findById(id: string): Promise<LeaveRequest | null> {
    const { rows } = await db.query(
      'SELECT * FROM leave_requests WHERE id = $1',
      [id],
    );
    return rows.length ? rowToEntity(rows[0]) : null;
  }

  async findByEmployee(employeeId: string): Promise<LeaveRequest[]> {
    const { rows } = await db.query(
      'SELECT * FROM leave_requests WHERE employee_id = $1 ORDER BY created_at DESC',
      [employeeId],
    );
    return rows.map(rowToEntity);
  }

  async findPendingOlderThan(date: Date): Promise<LeaveRequest[]> {
    const { rows } = await db.query(
      `SELECT * FROM leave_requests
       WHERE status = 'Pending' AND created_at < $1
       ORDER BY created_at ASC`,
      [date],
    );
    return rows.map(rowToEntity);
  }

  async findApprovedForEmployees(
    employeeIds: string[],
    from: Date,
    to: Date,
  ): Promise<LeaveRequest[]> {
    if (employeeIds.length === 0) return [];
    const { rows } = await db.query(
      `SELECT * FROM leave_requests
       WHERE employee_id = ANY($1)
         AND status      = 'Approved'
         AND start_date  <= $3
         AND end_date    >= $2
       ORDER BY start_date ASC`,
      [employeeIds, from, to],
    );
    return rows.map(rowToEntity);
  }
}
