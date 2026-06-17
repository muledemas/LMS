import { v4 as uuid } from 'uuid';
import type { HRISEmployee } from '@domain/entities/HRISEmployee';
import type { EmployeeRepository } from '@application/ports/EmployeeRepository';
import type { AuditLogRepository } from '@application/ports/AuditLogRepository';
import { AuditLog } from '@domain/entities/AuditLog';

export interface SyncHRISResult {
  upserted: number;
  errors: string[];
}

export class SyncHRISEmployeesUseCase {
  constructor(
    private readonly employeeRepo: EmployeeRepository,
    private readonly auditLogRepo?: AuditLogRepository,
  ) {}

  async execute(payload: HRISEmployee[]): Promise<SyncHRISResult> {
    let upserted = 0;
    const errors: string[] = [];

    for (const record of payload) {
      try {
        let managerId: string | null = null;
        if (record.managerExternalId) {
          const manager = await this.employeeRepo.findByExternalId(record.managerExternalId);
          managerId = manager?.id ?? null;
        }

        await this.employeeRepo.upsertFromHRIS({
          externalId:   record.externalId,
          email:        record.email,
          name:         record.name,
          role:         record.role,
          department:   record.department,
          grade:        record.grade,
          region:       record.region,
          contractType: record.contractType,
          managerId,
        });
        upserted++;
      } catch (err) {
        errors.push(`${record.externalId}: ${(err as Error).message}`);
      }
    }

    void this.auditLogRepo?.save(new AuditLog({
      id: uuid(), actorId: 'system', action: 'accrual_processed',
      entityType: 'HRISSync', entityId: 'batch',
      metadata: { upserted, errors: errors.length },
      createdAt: new Date(),
    }));

    return { upserted, errors };
  }
}
