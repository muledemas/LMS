export interface UtilizationRow {
  employeeId: string;
  employeeName: string;
  department: string | null;
  leaveType: string;
  totalDays: number;
}

export interface PendingApprovalsSummary {
  total: number;
  oldestPendingAt: Date | null;
}

export interface ForecastRow {
  date: string;
  department: string | null;
  headcount: number;
  onLeave: number;
  available: number;
}

export interface ReportRepository {
  getLeaveUtilization(from: Date, to: Date): Promise<UtilizationRow[]>;
  getPendingApprovalsSummary(): Promise<PendingApprovalsSummary>;
  getHeadcountForecast(from: Date, to: Date): Promise<ForecastRow[]>;
}
