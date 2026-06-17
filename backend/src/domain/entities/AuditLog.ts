export type AuditAction =
  | 'leave_submitted'
  | 'leave_approved'
  | 'leave_rejected'
  | 'leave_cancelled'
  | 'balance_adjusted'
  | 'policy_upserted'
  | 'blackout_created'
  | 'accrual_processed'
  | 'carry_over_processed';

export interface AuditLogProps {
  id: string;
  actorId: string;
  action: AuditAction;
  entityType: string;
  entityId: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
}

export class AuditLog {
  readonly id: string;
  readonly actorId: string;
  readonly action: AuditAction;
  readonly entityType: string;
  readonly entityId: string;
  readonly metadata: Record<string, unknown>;
  readonly createdAt: Date;

  constructor(props: AuditLogProps) {
    this.id         = props.id;
    this.actorId    = props.actorId;
    this.action     = props.action;
    this.entityType = props.entityType;
    this.entityId   = props.entityId;
    this.metadata   = props.metadata;
    this.createdAt  = props.createdAt;
  }
}
