import { v4 as uuid } from 'uuid';
import { LeaveStatus } from '@domain/value-objects/LeaveStatus';
import { LeaveRequestRepository } from '@application/ports/LeaveRequestRepository';
import { EmployeeRepository } from '@application/ports/EmployeeRepository';
import { NotificationService } from '@application/ports/NotificationService';
import { AuditLogRepository } from '@application/ports/AuditLogRepository';
import { AuditLog } from '@domain/entities/AuditLog';

export interface RejectLeaveRequestInput {
  requestId: string;
  approverId: string;
  comment?: string;
}

export class RejectLeaveRequestUseCase {
  constructor(
    private readonly leaveRequestRepo: LeaveRequestRepository,
    private readonly employeeRepo: EmployeeRepository,
    private readonly notifications: NotificationService,
    private readonly auditLogRepo?: AuditLogRepository,
  ) {}

  async execute(input: RejectLeaveRequestInput): Promise<void> {
    const request = await this.leaveRequestRepo.findById(input.requestId);
    if (!request) throw new Error('Leave request not found');

    if (request.currentApproverId !== input.approverId) {
      throw new Error('Not authorised to reject this request');
    }

    request.transition(LeaveStatus.Rejected);
    await this.leaveRequestRepo.save(request);

    const employee = await this.employeeRepo.findById(request.employeeId);
    if (!employee) throw new Error('Employee not found');

    void this.notifications.send({
      recipientId:    employee.id,
      recipientEmail: employee.email,
      type:           'leave_rejected',
      subject:        'Your leave request has been rejected',
      body:           `Your ${request.type} leave request from ${request.startDate.toDateString()} to ${request.endDate.toDateString()} has been rejected.${input.comment ? ` Reason: ${input.comment}` : ''}`,
      referenceId:    request.id,
    }).catch(err => console.error('[notifications] leave_rejected failed:', (err as Error).message));

    void this.auditLogRepo?.save(new AuditLog({
      id: uuid(), actorId: input.approverId, action: 'leave_rejected',
      entityType: 'LeaveRequest', entityId: request.id,
      metadata: { employeeId: request.employeeId, comment: input.comment ?? null },
      createdAt: new Date(),
    }));
  }
}
