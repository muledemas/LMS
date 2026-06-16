import { EmployeeRepository } from '@application/ports/EmployeeRepository';
import { LeaveRequestRepository } from '@application/ports/LeaveRequestRepository';

export interface CheckTeamCoverageInput {
  employeeId: string;
  startDate: Date;
  endDate: Date;
  threshold?: number;
}

export interface CoverageResult {
  teamSize: number;
  threshold: number;
  wouldViolate: boolean;
  minCoverage: number;
  conflictDates: string[];
}

function eachWeekday(from: Date, to: Date): Date[] {
  const days: Date[] = [];
  const cur = new Date(from);
  cur.setHours(0, 0, 0, 0);
  const end = new Date(to);
  end.setHours(23, 59, 59, 999);
  while (cur <= end) {
    const dow = cur.getDay();
    if (dow !== 0 && dow !== 6) days.push(new Date(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return days;
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export class CheckTeamCoverageUseCase {
  constructor(
    private readonly employeeRepo: EmployeeRepository,
    private readonly leaveRequestRepo: LeaveRequestRepository,
  ) {}

  async execute(input: CheckTeamCoverageInput): Promise<CoverageResult> {
    const threshold = input.threshold ?? 50;

    const employee = await this.employeeRepo.findById(input.employeeId);
    if (!employee?.managerId) {
      return { teamSize: 1, threshold, wouldViolate: false, minCoverage: 100, conflictDates: [] };
    }

    const team     = await this.employeeRepo.findByManagerId(employee.managerId);
    const teamSize = team.length;
    if (teamSize === 0) {
      return { teamSize: 0, threshold, wouldViolate: false, minCoverage: 100, conflictDates: [] };
    }

    const existingLeaves = await this.leaveRequestRepo.findApprovedForEmployees(
      team.map(e => e.id),
      input.startDate,
      input.endDate,
    );

    const weekdays      = eachWeekday(input.startDate, input.endDate);
    const conflictDates: string[] = [];
    let minCoverage     = 100;

    for (const day of weekdays) {
      const dayStart = new Date(day); dayStart.setHours(0, 0, 0, 0);
      const dayEnd   = new Date(day); dayEnd.setHours(23, 59, 59, 999);

      const alreadyOut = existingLeaves.filter(l =>
        l.startDate <= dayEnd && l.endDate >= dayStart,
      ).length;

      // +1 for the proposed new leave
      const totalOut = alreadyOut + 1;
      const coverage = Math.round(((teamSize - totalOut) / teamSize) * 100);

      if (coverage < minCoverage) minCoverage = coverage;
      if (coverage < threshold) conflictDates.push(isoDate(day));
    }

    return {
      teamSize,
      threshold,
      wouldViolate: conflictDates.length > 0,
      minCoverage,
      conflictDates,
    };
  }
}
