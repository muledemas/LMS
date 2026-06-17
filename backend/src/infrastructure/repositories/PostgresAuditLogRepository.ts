import { db } from '@infrastructure/database/client';
import { AuditLog, AuditAction } from '@domain/entities/AuditLog';
import type { AuditLogRepository, AuditLogFilters } from '@application/ports/AuditLogRepository';

function rowToAuditLog(row: Record<string, unknown>): AuditLog {
  return new AuditLog({
    id:         row.id as string,
    actorId:    row.actor_id as string,
    action:     row.action as AuditAction,
    entityType: row.entity_type as string,
    entityId:   row.entity_id as string,
    metadata:   row.metadata as Record<string, unknown>,
    createdAt:  new Date(row.created_at as string),
  });
}

export class PostgresAuditLogRepository implements AuditLogRepository {
  async save(log: AuditLog): Promise<void> {
    await db.query(
      `INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, metadata, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [log.id, log.actorId, log.action, log.entityType, log.entityId, log.metadata, log.createdAt],
    );
  }

  async findAll(filters: AuditLogFilters = {}): Promise<AuditLog[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];
    let idx = 1;

    if (filters.actorId)    { conditions.push(`actor_id = $${idx++}`);    params.push(filters.actorId); }
    if (filters.action)     { conditions.push(`action = $${idx++}`);      params.push(filters.action); }
    if (filters.entityType) { conditions.push(`entity_type = $${idx++}`); params.push(filters.entityType); }
    if (filters.entityId)   { conditions.push(`entity_id = $${idx++}`);   params.push(filters.entityId); }
    if (filters.from)       { conditions.push(`created_at >= $${idx++}`); params.push(filters.from); }
    if (filters.to)         { conditions.push(`created_at <= $${idx++}`); params.push(filters.to); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await db.query(
      `SELECT * FROM audit_logs ${where} ORDER BY created_at DESC`,
      params,
    );
    return rows.map(rowToAuditLog);
  }
}
