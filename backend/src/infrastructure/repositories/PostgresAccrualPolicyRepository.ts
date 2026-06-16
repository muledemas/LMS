import { db } from '@infrastructure/database/client';
import { AccrualPolicy, AccrualType } from '@domain/entities/AccrualPolicy';
import { LeaveType } from '@domain/value-objects/LeaveType';
import { AccrualPolicyRepository } from '@application/ports/AccrualPolicyRepository';

function rowToAccrualPolicy(row: Record<string, unknown>): AccrualPolicy {
  return new AccrualPolicy({
    id:            row.id as string,
    leaveType:     row.leave_type as LeaveType,
    accrualType:   row.accrual_type as AccrualType,
    amountDays:    Number(row.amount_days),
    carryOverMax:  row.carry_over_max !== null ? Number(row.carry_over_max) : null,
    effectiveFrom: new Date(row.effective_from as string),
    active:        row.active as boolean,
  });
}

export class PostgresAccrualPolicyRepository implements AccrualPolicyRepository {
  async findAllActive(): Promise<AccrualPolicy[]> {
    const { rows } = await db.query(
      'SELECT * FROM accrual_policies WHERE active = TRUE',
    );
    return rows.map(rowToAccrualPolicy);
  }

  async findByLeaveType(leaveType: LeaveType): Promise<AccrualPolicy | null> {
    const { rows } = await db.query(
      'SELECT * FROM accrual_policies WHERE leave_type = $1 AND active = TRUE LIMIT 1',
      [leaveType],
    );
    return rows.length ? rowToAccrualPolicy(rows[0]) : null;
  }

  async save(policy: AccrualPolicy): Promise<void> {
    await db.query(
      `INSERT INTO accrual_policies
         (id, leave_type, accrual_type, amount_days, carry_over_max, effective_from, active)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (id) DO UPDATE SET
         leave_type     = EXCLUDED.leave_type,
         accrual_type   = EXCLUDED.accrual_type,
         amount_days    = EXCLUDED.amount_days,
         carry_over_max = EXCLUDED.carry_over_max,
         effective_from = EXCLUDED.effective_from,
         active         = EXCLUDED.active`,
      [
        policy.id, policy.leaveType, policy.accrualType,
        policy.amountDays, policy.carryOverMax, policy.effectiveFrom, policy.active,
      ],
    );
  }
}
