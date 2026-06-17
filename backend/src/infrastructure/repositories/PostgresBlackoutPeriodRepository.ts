import { db } from '@infrastructure/database/client';
import { BlackoutPeriod } from '@domain/entities/BlackoutPeriod';
import type { BlackoutPeriodRepository } from '@application/ports/BlackoutPeriodRepository';
import type { LeaveType } from '@domain/value-objects/LeaveType';

function rowToPeriod(row: Record<string, unknown>): BlackoutPeriod {
  return new BlackoutPeriod({
    id: row.id as string,
    leaveType: (row.leave_type as LeaveType | null) ?? null,
    startDate: new Date(row.start_date as string),
    endDate: new Date(row.end_date as string),
    reason: row.reason as string,
  });
}

export class PostgresBlackoutPeriodRepository implements BlackoutPeriodRepository {
  async findOverlapping(leaveType: LeaveType, startDate: Date, endDate: Date): Promise<BlackoutPeriod[]> {
    const { rows } = await db.query(
      `SELECT * FROM blackout_periods
       WHERE start_date <= $1 AND end_date >= $2
         AND (leave_type IS NULL OR leave_type = $3)`,
      [endDate, startDate, leaveType],
    );
    return rows.map(rowToPeriod);
  }

  async findAll(): Promise<BlackoutPeriod[]> {
    const { rows } = await db.query(
      'SELECT * FROM blackout_periods ORDER BY start_date',
    );
    return rows.map(rowToPeriod);
  }

  async save(period: BlackoutPeriod): Promise<void> {
    await db.query(
      `INSERT INTO blackout_periods (id, leave_type, start_date, end_date, reason)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO UPDATE SET
         leave_type = EXCLUDED.leave_type,
         start_date = EXCLUDED.start_date,
         end_date   = EXCLUDED.end_date,
         reason     = EXCLUDED.reason`,
      [period.id, period.leaveType, period.startDate, period.endDate, period.reason],
    );
  }
}
