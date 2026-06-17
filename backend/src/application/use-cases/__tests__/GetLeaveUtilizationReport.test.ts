import { GetLeaveUtilizationReportUseCase } from '../GetLeaveUtilizationReport';
import type { ReportRepository, UtilizationRow, PendingApprovalsSummary } from '@application/ports/ReportRepository';

function makeMock() {
  const reportRepo: jest.Mocked<ReportRepository> = {
    getLeaveUtilization: jest.fn(),
    getPendingApprovalsSummary: jest.fn(),
    getHeadcountForecast: jest.fn(),
  };
  return reportRepo;
}

const rows: UtilizationRow[] = [
  { employeeId: 'e1', employeeName: 'Alice', department: 'Eng', leaveType: 'Annual', totalDays: 5 },
  { employeeId: 'e2', employeeName: 'Bob',   department: 'HR',  leaveType: 'Sick',   totalDays: 2 },
];

const pending: PendingApprovalsSummary = { total: 3, oldestPendingAt: new Date('2025-06-01') };

describe('GetLeaveUtilizationReportUseCase — FR-22 / MAT-12', () => {
  it('returns utilization rows and pending summary for a given date range', async () => {
    const repo = makeMock();
    repo.getLeaveUtilization.mockResolvedValue(rows);
    repo.getPendingApprovalsSummary.mockResolvedValue(pending);

    const useCase = new GetLeaveUtilizationReportUseCase(repo);
    const result = await useCase.execute({
      from: new Date('2025-01-01'),
      to:   new Date('2025-06-30'),
    });

    expect(result.rows).toHaveLength(2);
    expect(result.rows[0].employeeName).toBe('Alice');
    expect(result.pendingApprovals.total).toBe(3);
    expect(repo.getLeaveUtilization).toHaveBeenCalledWith(
      new Date('2025-01-01'), new Date('2025-06-30'),
    );
  });

  it('returns empty rows when no approved leave in range', async () => {
    const repo = makeMock();
    repo.getLeaveUtilization.mockResolvedValue([]);
    repo.getPendingApprovalsSummary.mockResolvedValue({ total: 0, oldestPendingAt: null });

    const useCase = new GetLeaveUtilizationReportUseCase(repo);
    const result = await useCase.execute({
      from: new Date('2025-01-01'),
      to:   new Date('2025-01-31'),
    });

    expect(result.rows).toEqual([]);
    expect(result.pendingApprovals.total).toBe(0);
  });
});
