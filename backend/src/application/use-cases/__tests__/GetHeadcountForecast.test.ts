import { GetHeadcountForecastUseCase } from '../GetHeadcountForecast';
import type { ReportRepository, ForecastRow } from '@application/ports/ReportRepository';

function makeMock() {
  const reportRepo: jest.Mocked<ReportRepository> = {
    getLeaveUtilization: jest.fn(),
    getPendingApprovalsSummary: jest.fn(),
    getHeadcountForecast: jest.fn(),
  };
  return reportRepo;
}

const forecastRows: ForecastRow[] = [
  { date: '2025-07-01', department: 'Engineering', headcount: 10, onLeave: 2, available: 8 },
  { date: '2025-07-01', department: 'HR',          headcount: 5,  onLeave: 0, available: 5 },
  { date: '2025-07-02', department: 'Engineering', headcount: 10, onLeave: 3, available: 7 },
];

describe('GetHeadcountForecastUseCase — FR-23', () => {
  it('returns forecast rows grouped by date and department', async () => {
    const repo = makeMock();
    repo.getHeadcountForecast.mockResolvedValue(forecastRows);

    const useCase = new GetHeadcountForecastUseCase(repo);
    const result = await useCase.execute({
      from: new Date('2025-07-01'),
      to:   new Date('2025-07-07'),
    });

    expect(result).toHaveLength(3);
    expect(result[0].department).toBe('Engineering');
    expect(result[0].available).toBe(8);
    expect(repo.getHeadcountForecast).toHaveBeenCalledWith(
      new Date('2025-07-01'), new Date('2025-07-07'),
    );
  });

  it('returns empty array when no data in range', async () => {
    const repo = makeMock();
    repo.getHeadcountForecast.mockResolvedValue([]);

    const useCase = new GetHeadcountForecastUseCase(repo);
    const result = await useCase.execute({ from: new Date('2025-07-01'), to: new Date('2025-07-07') });

    expect(result).toEqual([]);
  });
});
