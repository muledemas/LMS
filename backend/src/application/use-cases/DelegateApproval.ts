import { LeaveRequestRepository } from '@application/ports/LeaveRequestRepository';
import { EmployeeRepository } from '@application/ports/EmployeeRepository';
import { NotificationService } from '@application/ports/NotificationService';

export interface DelegateApprovalInput {
  requestId: string;
  managerId: string;
  delegateId: string;
}

export class DelegateApprovalUseCase {
  constructor(
    private readonly leaveRequestRepo: LeaveRequestRepository,
    private readonly employeeRepo: EmployeeRepository,
    private readonly notifications: NotificationService,
  ) {}

  async execute(input: DelegateApprovalInput): Promise<void> {
    const request = await this.leaveRequestRepo.findById(input.requestId);
    if (!request) throw new Error('Leave request not found');

    if (request.managerId !== input.managerId) {
      throw new Error('Only the assigned manager can delegate approval');
    }

    const delegate = await this.employeeRepo.findById(input.delegateId);
    if (!delegate) throw new Error('Delegate employee not found');

    request.delegateId = input.delegateId;
    request.updatedAt  = new Date();
    await this.leaveRequestRepo.save(request);

    await this.notifications.send({
      recipientId:    delegate.id,
      recipientEmail: delegate.email,
      type:           'leave_submitted',
      subject:        'Leave request delegated to you for approval',
      body:           `You have been assigned as the approver for a leave request (ID: ${request.id}).`,
      referenceId:    request.id,
    });
  }
}
