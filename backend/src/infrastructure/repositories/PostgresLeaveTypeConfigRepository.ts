import { db } from '@infrastructure/database/client';
import { LeaveTypeConfig } from '@domain/entities/LeaveTypeConfig';
import type { LeaveTypeConfigRepository } from '@application/ports/LeaveTypeConfigRepository';
import type { LeaveType } from '@domain/value-objects/LeaveType';

function rowToConfig(row: Record<string, unknown>): LeaveTypeConfig {
  return new LeaveTypeConfig({
    id: row.id as string,
    leaveType: row.leave_type as LeaveType,
    defaultEntitlementDays: Number(row.default_entitlement_days),
    maxBalance: row.max_balance != null ? Number(row.max_balance) : null,
    active: row.active as boolean,
  });
}

export class PostgresLeaveTypeConfigRepository implements LeaveTypeConfigRepository {
  async findAll(): Promise<LeaveTypeConfig[]> {
    const { rows } = await db.query(
      'SELECT * FROM leave_type_configs ORDER BY leave_type',
    );
    return rows.map(rowToConfig);
  }

  async findByLeaveType(leaveType: LeaveType): Promise<LeaveTypeConfig | null> {
    const { rows } = await db.query(
      'SELECT * FROM leave_type_configs WHERE leave_type = $1',
      [leaveType],
    );
    return rows.length ? rowToConfig(rows[0]) : null;
  }

  async save(config: LeaveTypeConfig): Promise<void> {
    await db.query(
      `INSERT INTO leave_type_configs
         (id, leave_type, default_entitlement_days, max_balance, active, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       ON CONFLICT (leave_type) DO UPDATE SET
         default_entitlement_days = EXCLUDED.default_entitlement_days,
         max_balance              = EXCLUDED.max_balance,
         active                   = EXCLUDED.active,
         updated_at               = NOW()`,
      [config.id, config.leaveType, config.defaultEntitlementDays, config.maxBalance, config.active],
    );
  }
}
