import { LeaveStatus } from '@domain/value-objects/LeaveStatus';
import { LeaveRequestRepository } from '@application/ports/LeaveRequestRepository';
import { EmployeeRepository } from '@application/ports/EmployeeRepository';
import { NotificationService } from '@application/ports/NotificationService';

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

    await this.notifications.send({
      recipientId:    employee.id,
      recipientEmail: employee.email,
      type:           'leave_rejected',
      subject:        'Your leave request has been rejected',
      body:           `Your ${request.type} leave request from ${request.startDate.toDateString()} to ${request.endDate.toDateString()} has been rejected.${input.comment ? ` Reason: ${input.comment}` : ''}`,
      referenceId:    request.id,
    });
  }
}
