import { LeaveType } from '@domain/value-objects/LeaveType';
import { LeaveStatus } from '@domain/value-objects/LeaveStatus';
import { EmployeeRepository } from '@application/ports/EmployeeRepository';
import { LeaveRequestRepository } from '@application/ports/LeaveRequestRepository';

export interface TeamCalendarEntry {
  requestId: string;
  employeeId: string;
  employeeName: string;
  leaveType: LeaveType;
  startDate: Date;
  endDate: Date;
  workingDays: number;
  status: LeaveStatus;
}

export interface GetTeamCalendarInput {
  managerId: string;
  from: Date;
  to: Date;
}

export class GetTeamCalendarUseCase {
  constructor(
    private readonly employeeRepo: EmployeeRepository,
    private readonly leaveRequestRepo: LeaveRequestRepository,
  ) {}

  async execute(input: GetTeamCalendarInput): Promise<TeamCalendarEntry[]> {
    const reports = await this.employeeRepo.findByManagerId(input.managerId);
    if (reports.length === 0) return [];

    const nameById = new Map(reports.map(e => [e.id, e.name]));

    const leaves = await this.leaveRequestRepo.findApprovedForEmployees(
      reports.map(e => e.id),
      input.from,
      input.to,
    );

    return leaves.map(l => ({
      requestId:    l.id,
      employeeId:   l.employeeId,
      employeeName: nameById.get(l.employeeId) ?? 'Unknown',
      leaveType:    l.type,
      startDate:    l.startDate,
      endDate:      l.endDate,
      workingDays:  l.workingDays,
      status:       l.status,
    }));
  }
}
