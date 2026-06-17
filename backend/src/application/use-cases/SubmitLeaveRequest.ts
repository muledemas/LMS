import { v4 as uuid } from 'uuid';
import { LeaveRequest } from '@domain/entities/LeaveRequest';
import { DateRange } from '@domain/value-objects/DateRange';
import { LeaveStatus } from '@domain/value-objects/LeaveStatus';
import { LeaveType } from '@domain/value-objects/LeaveType';
import { LeaveRequestRepository } from '@application/ports/LeaveRequestRepository';
import { LeaveBalanceRepository } from '@application/ports/LeaveBalanceRepository';
import { EmployeeRepository } from '@application/ports/EmployeeRepository';
import { NotificationService } from '@application/ports/NotificationService';
import { BlackoutPeriodRepository } from '@application/ports/BlackoutPeriodRepository';
import { AuditLogRepository } from '@application/ports/AuditLogRepository';
import { AuditLog } from '@domain/entities/AuditLog';

export interface SubmitLeaveRequestInput {
  employeeId: string;
  type: LeaveType;
  startDate: Date;
  endDate: Date;
  note?: string;
}

export interface SubmitLeaveRequestOutput {
  request: LeaveRequest;
}

export class SubmitLeaveRequestUseCase {
  constructor(
    private readonly leaveRequestRepo: LeaveRequestRepository,
    private readonly leaveBalanceRepo: LeaveBalanceRepository,
    private readonly employeeRepo: EmployeeRepository,
    private readonly notifications: NotificationService,
    private readonly blackoutPeriodRepo: BlackoutPeriodRepository,
    private readonly auditLogRepo?: AuditLogRepository,
  ) {}

  async execute(input: SubmitLeaveRequestInput): Promise<SubmitLeaveRequestOutput> {
    const employee = await this.employeeRepo.findById(input.employeeId);
    if (!employee) throw new Error('Employee not found');
    if (!employee.managerId) throw new Error('Employee has no assigned manager');
    if (!employee.skipLevelId) throw new Error('Employee has no skip-level manager configured');

    const dateRange = new DateRange(input.startDate, input.endDate);

    const blackouts = await this.blackoutPeriodRepo.findOverlapping(
      input.type, input.startDate, input.endDate,
    );
    if (blackouts.length > 0) {
      throw new Error(
        `Leave request overlaps a blackout period: "${blackouts[0].reason}"`,
      );
    }

    const balance = await this.leaveBalanceRepo.findByEmployeeAndType(
      input.employeeId,
      input.type,
    );

    if (!balance || !balance.canDeduct(dateRange.workingDays)) {
      const available = balance?.available ?? 0;
      throw new Error(
        `Insufficient balance: ${available} day(s) available, ${dateRange.workingDays} requested`,
      );
    }

    const manager = await this.employeeRepo.findById(employee.managerId);
    if (!manager) throw new Error('Manager not found');

    const now = new Date();
    const request = new LeaveRequest({
      id:          uuid(),
      employeeId:  input.employeeId,
      managerId:   employee.managerId,
      skipLevelId: employee.skipLevelId,
      type:        input.type,
      startDate:   input.startDate,
      endDate:     input.endDate,
      workingDays: dateRange.workingDays,
      status:      LeaveStatus.Pending,
      note:        input.note,
      createdAt:   now,
      updatedAt:   now,
    });

    await this.leaveRequestRepo.save(request);

    // FR-03: notify manager (best-effort — SMTP failure must not block the submission)
    void this.notifications.send({
      recipientId:    manager.id,
      recipientEmail: manager.email,
      type:           'leave_submitted',
      subject:        `Leave request from ${employee.name}`,
      body:           `${employee.name} has submitted a ${input.type} leave request from ${input.startDate.toDateString()} to ${input.endDate.toDateString()} (${dateRange.workingDays} working days).`,
      referenceId:    request.id,
    }).catch(err => console.error('[notifications] leave_submitted failed:', (err as Error).message));

    void this.auditLogRepo?.save(new AuditLog({
      id: uuid(), actorId: input.employeeId, action: 'leave_submitted',
      entityType: 'LeaveRequest', entityId: request.id,
      metadata: { leaveType: input.type, workingDays: dateRange.workingDays },
      createdAt: now,
    }));

    return { request };
  }
}
