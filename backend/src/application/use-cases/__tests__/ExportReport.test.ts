import { ExportReportUseCase } from '../ExportReport';
import type { UtilizationRow } from '@application/ports/ReportRepository';

const rows: UtilizationRow[] = [
  { employeeId: 'e1', employeeName: 'Alice', department: 'Eng', leaveType: 'Annual', totalDays: 5 },
  { employeeId: 'e2', employeeName: 'Bob',   department: 'HR',  leaveType: 'Sick',   totalDays: 2 },
];

describe('ExportReportUseCase — FR-24', () => {
  it('produces a CSV buffer with a header row and one data row per entry', async () => {
    const useCase = new ExportReportUseCase();
    const buffer = await useCase.execute({ format: 'csv', rows });

    const csv = buffer.toString('utf8');
    const lines = csv.trim().split('\n');
    expect(lines[0]).toContain('Employee ID');
    expect(lines[0]).toContain('Employee Name');
    expect(lines[0]).toContain('Leave Type');
    expect(lines[0]).toContain('Total Days');
    expect(lines).toHaveLength(rows.length + 1);
    expect(lines[1]).toContain('Alice');
    expect(lines[2]).toContain('Bob');
  });

  it('produces a non-empty PDF buffer', async () => {
    const useCase = new ExportReportUseCase();
    const buffer = await useCase.execute({ format: 'pdf', rows });

    expect(buffer.length).toBeGreaterThan(100);
    // PDF magic bytes: %PDF
    expect(buffer.slice(0, 4).toString()).toBe('%PDF');
  });

  it('produces a CSV with correct data values', async () => {
    const useCase = new ExportReportUseCase();
    const buffer = await useCase.execute({ format: 'csv', rows });
    const csv = buffer.toString('utf8');

    expect(csv).toContain('Annual');
    expect(csv).toContain('5');
    expect(csv).toContain('Eng');
  });
});
