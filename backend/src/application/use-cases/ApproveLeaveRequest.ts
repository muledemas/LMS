import { LeaveStatus } from '@domain/value-objects/LeaveStatus';
import { LeaveRequestRepository } from '@application/ports/LeaveRequestRepository';
import { LeaveBalanceRepository } from '@application/ports/LeaveBalanceRepository';
import { EmployeeRepository } from '@application/ports/EmployeeRepository';
import { NotificationService } from '@application/ports/NotificationService';

export interface ApproveLeaveRequestInput {
  requestId: string;
  approverId: string;
}

export class ApproveLeaveRequestUseCase {
  constructor(
    private readonly leaveRequestRepo: LeaveRequestRepository,
    private readonly leaveBalanceRepo: LeaveBalanceRepository,
    private readonly employeeRepo: EmployeeRepository,
    private readonly notifications: NotificationService,
  ) {}

  async execute(input: ApproveLeaveRequestInput): Promise<void> {
    const request = await this.leaveRequestRepo.findById(input.requestId);
    if (!request) throw new Error('Leave request not found');

    if (request.currentApproverId !== input.approverId) {
      throw new Error('Not authorised to approve this request');
    }

    const balance = await this.leaveBalanceRepo.findByEmployeeAndType(
      request.employeeId,
      request.type,
    );
    if (!balance) throw new Error('Leave balance record not found');

    balance.deduct(request.workingDays);
    await this.leaveBalanceRepo.save(balance);

    request.transition(LeaveStatus.Approved);
    await this.leaveRequestRepo.save(request);

    const employee = await this.employeeRepo.findById(request.employeeId);
    if (!employee) throw new Error('Employee not found');

    // FR-05: notify employee synchronously
    await this.notifications.send({
      recipientId:    employee.id,
      recipientEmail: employee.email,
      type:           'leave_approved',
      subject:        'Your leave request has been approved',
      body:           `Your ${request.type} leave request from ${request.startDate.toDateString()} to ${request.endDate.toDateString()} has been approved.`,
      referenceId:    request.id,
    });
  }
}
