import type { AuditLog, AuditAction } from '@domain/entities/AuditLog';

export interface AuditLogFilters {
  actorId?: string;
  action?: AuditAction;
  entityType?: string;
  entityId?: string;
  from?: Date;
  to?: Date;
}

export interface AuditLogRepository {
  save(log: AuditLog): Promise<void>;
  findAll(filters?: AuditLogFilters): Promise<AuditLog[]>;
}
