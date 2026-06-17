import type { LeaveRequestRepository } from '@application/ports/LeaveRequestRepository';
import type { EmployeeRepository } from '@application/ports/EmployeeRepository';
import { LeaveType } from '@domain/value-objects/LeaveType';

export interface ExportPayrollInput {
  from: Date;
  to: Date;
  format: 'csv' | 'json';
}

const CSV_HEADERS = ['Employee ID', 'Employee Name', 'Department', 'Start Date', 'End Date', 'Working Days', 'Leave Type: Unpaid'];

function csvEscape(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export class ExportPayrollUseCase {
  constructor(
    private readonly leaveRequestRepo: LeaveRequestRepository,
    private readonly employeeRepo: EmployeeRepository,
  ) {}

  async execute(input: ExportPayrollInput): Promise<Buffer> {
    const allEmployees = await this.employeeRepo.findAll();
    const employeeIds  = allEmployees.map(e => e.id);

    const allLeave = await this.leaveRequestRepo.findApprovedForEmployees(
      employeeIds, input.from, input.to,
    );

    const unpaidLeave = allLeave.filter(r => r.type === LeaveType.Unpaid);

    const employeeById = new Map(allEmployees.map(e => [e.id, e]));

    if (input.format === 'csv') {
      const lines = [CSV_HEADERS.join(',')];
      for (const leave of unpaidLeave) {
        const emp = employeeById.get(leave.employeeId);
        lines.push([
          leave.employeeId,
          csvEscape(emp?.name ?? ''),
          csvEscape(emp?.department ?? ''),
          leave.startDate.toISOString().slice(0, 10),
          leave.endDate.toISOString().slice(0, 10),
          String(leave.workingDays),
          'Unpaid',
        ].join(','));
      }
      return Buffer.from(lines.join('\n'), 'utf8');
    }

    const records = unpaidLeave.map(leave => {
      const emp = employeeById.get(leave.employeeId);
      return {
        employeeId:   leave.employeeId,
        employeeName: emp?.name ?? '',
        department:   emp?.department ?? null,
        startDate:    leave.startDate.toISOString().slice(0, 10),
        endDate:      leave.endDate.toISOString().slice(0, 10),
        workingDays:  leave.workingDays,
        leaveType:    'Unpaid',
      };
    });
    return Buffer.from(JSON.stringify(records, null, 2), 'utf8');
  }
}
