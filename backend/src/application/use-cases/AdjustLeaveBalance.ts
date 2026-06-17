import { v4 as uuidv4 } from 'uuid';
import { LeaveBalance } from '@domain/entities/LeaveBalance';
import { LeaveTransaction } from '@domain/entities/LeaveTransaction';
import type { LeaveBalanceRepository } from '@application/ports/LeaveBalanceRepository';
import type { LeaveTransactionRepository } from '@application/ports/LeaveTransactionRepository';
import type { AuditLogRepository } from '@application/ports/AuditLogRepository';
import { AuditLog } from '@domain/entities/AuditLog';
import type { LeaveType } from '@domain/value-objects/LeaveType';

export interface AdjustLeaveBalanceInput {
  employeeId: string;
  leaveType: LeaveType;
  adjustmentDays: number;
  reason: string;
  actorId?: string;
}

export class AdjustLeaveBalanceUseCase {
  constructor(
    private readonly leaveBalanceRepo: LeaveBalanceRepository,
    private readonly leaveTransactionRepo: LeaveTransactionRepository,
    private readonly auditLogRepo?: AuditLogRepository,
  ) {}

  async execute(input: AdjustLeaveBalanceInput): Promise<LeaveBalance> {
    const { employeeId, leaveType, adjustmentDays, reason } = input;
    let balance = await this.leaveBalanceRepo.findByEmployeeAndType(employeeId, leaveType);
    if (!balance) {
      balance = new LeaveBalance({ employeeId, leaveType, available: 0, used: 0 });
    }

    if (adjustmentDays > 0) {
      balance.credit(adjustmentDays);
    } else if (adjustmentDays < 0) {
      const absDays = Math.abs(adjustmentDays);
      if (balance.available < absDays) {
        throw new Error(
          `Insufficient balance: ${balance.available} day(s) available, ${absDays} requested`,
        );
      }
      balance.deduct(absDays);
    }

    await this.leaveBalanceRepo.save(balance);

    const tx = new LeaveTransaction({
      id: uuidv4(),
      employeeId,
      leaveType,
      kind: adjustmentDays >= 0 ? 'credit' : 'debit',
      days: Math.abs(adjustmentDays),
      reason,
      referenceId: null,
      createdAt: new Date(),
    });
    await this.leaveTransactionRepo.save(tx);

    if (input.actorId) {
      void this.auditLogRepo?.save(new AuditLog({
        id: uuidv4(), actorId: input.actorId, action: 'balance_adjusted',
        entityType: 'LeaveBalance', entityId: `${employeeId}:${leaveType}`,
        metadata: { adjustmentDays, reason },
        createdAt: new Date(),
      }));
    }

    return balance;
  }
}
