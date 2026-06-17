import type { AuditLogRepository, AuditLogFilters } from '@application/ports/AuditLogRepository';
import type { AuditLog } from '@domain/entities/AuditLog';

export class GetAuditLogUseCase {
  constructor(private readonly auditLogRepo: AuditLogRepository) {}

  async execute(filters: AuditLogFilters): Promise<AuditLog[]> {
    return this.auditLogRepo.findAll(filters);
  }
}
