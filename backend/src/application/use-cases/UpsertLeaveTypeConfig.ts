import { v4 as uuidv4 } from 'uuid';
import { LeaveTypeConfig } from '@domain/entities/LeaveTypeConfig';
import type { LeaveTypeConfigRepository } from '@application/ports/LeaveTypeConfigRepository';
import type { AuditLogRepository } from '@application/ports/AuditLogRepository';
import { AuditLog } from '@domain/entities/AuditLog';
import type { LeaveType } from '@domain/value-objects/LeaveType';

export interface UpsertLeaveTypeConfigInput {
  leaveType: LeaveType;
  defaultEntitlementDays: number;
  maxBalance: number | null;
  active: boolean;
}

export interface UpsertLeaveTypeConfigOptions {
  actorId?: string;
  auditLogRepo?: AuditLogRepository;
}

export class UpsertLeaveTypeConfigUseCase {
  constructor(private readonly repo: LeaveTypeConfigRepository) {}

  async execute(input: UpsertLeaveTypeConfigInput, opts?: UpsertLeaveTypeConfigOptions): Promise<LeaveTypeConfig> {
    const existing = await this.repo.findByLeaveType(input.leaveType);
    const config = new LeaveTypeConfig({
      id: existing?.id ?? uuidv4(),
      leaveType: input.leaveType,
      defaultEntitlementDays: input.defaultEntitlementDays,
      maxBalance: input.maxBalance,
      active: input.active,
    });
    await this.repo.save(config);

    if (opts?.auditLogRepo && opts.actorId) {
      void opts.auditLogRepo.save(new AuditLog({
        id: uuidv4(), actorId: opts.actorId, action: 'policy_upserted',
        entityType: 'LeaveTypeConfig', entityId: config.id,
        metadata: { leaveType: config.leaveType, active: config.active },
        createdAt: new Date(),
      }));
    }

    return config;
  }
}
