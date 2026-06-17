import type { ReportRepository, UtilizationRow, PendingApprovalsSummary } from '@application/ports/ReportRepository';

export interface GetLeaveUtilizationReportInput {
  from: Date;
  to: Date;
}

export interface GetLeaveUtilizationReportOutput {
  rows: UtilizationRow[];
  pendingApprovals: PendingApprovalsSummary;
}

export class GetLeaveUtilizationReportUseCase {
  constructor(private readonly reportRepo: ReportRepository) {}

  async execute(input: GetLeaveUtilizationReportInput): Promise<GetLeaveUtilizationReportOutput> {
    const [rows, pendingApprovals] = await Promise.all([
      this.reportRepo.getLeaveUtilization(input.from, input.to),
      this.reportRepo.getPendingApprovalsSummary(),
    ]);
    return { rows, pendingApprovals };
  }
}
