export interface UtilizationRow {
  employeeId: string;
  employeeName: string;
  department: string | null;
  leaveType: string;
  totalDays: number;
}

export interface PendingApprovalsSummary {
  total: number;
  oldestPendingAt: string | null;
}

export interface UtilizationReport {
  rows: UtilizationRow[];
  pendingApprovals: PendingApprovalsSummary;
}

export interface ForecastRow {
  date: string;
  department: string | null;
  headcount: number;
  onLeave: number;
  available: number;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}
