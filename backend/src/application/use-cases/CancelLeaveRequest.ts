import { v4 as uuid } from 'uuid';
import { LeaveStatus } from '@domain/value-objects/LeaveStatus';
import { LeaveTransaction } from '@domain/entities/LeaveTransaction';
import { LeaveRequestRepository } from '@application/ports/LeaveRequestRepository';
import { LeaveBalanceRepository } from '@application/ports/LeaveBalanceRepository';
import { EmployeeRepository } from '@application/ports/EmployeeRepository';
import { NotificationService } from '@application/ports/NotificationService';
import { LeaveTransactionRepository } from '@application/ports/LeaveTransactionRepository';

export interface CancelLeaveRequestInput {
  requestId: string;
  requesterId: string;
}

export class CancelLeaveRequestUseCase {
  constructor(
    private readonly leaveRequestRepo: LeaveRequestRepository,
    private readonly leaveBalanceRepo: LeaveBalanceRepository,
    private readonly employeeRepo: EmployeeRepository,
    private readonly notifications: NotificationService,
    private readonly leaveTransactionRepo: LeaveTransactionRepository,
  ) {}

  async execute(input: CancelLeaveRequestInput): Promise<void> {
    const request = await this.leaveRequestRepo.findById(input.requestId);
    if (!request) throw new Error('Leave request not found');

    if (request.employeeId !== input.requesterId) {
      throw new Error('Not authorised to cancel this request');
    }

    if (!request.isCancellable()) {
      throw new Error('This request cannot be cancelled in its current state');
    }

    const wasApproved = request.status === LeaveStatus.Approved;

    request.transition(LeaveStatus.Cancelled);
    await this.leaveRequestRepo.save(request);

    // Restore balance only if the request was already approved
    if (wasApproved) {
      const balance = await this.leaveBalanceRepo.findByEmployeeAndType(
        request.employeeId,
        request.type,
      );
      if (balance) {
        balance.restore(request.workingDays);
        await this.leaveBalanceRepo.save(balance);

        await this.leaveTransactionRepo.save(new LeaveTransaction({
          id:          uuid(),
          employeeId:  request.employeeId,
          leaveType:   request.type,
          kind:        'credit',
          days:        request.workingDays,
          reason:      'Leave cancelled',
          referenceId: request.id,
          createdAt:   new Date(),
        }));
      }
    }

    const manager = await this.employeeRepo.findById(request.currentApproverId);
    if (manager) {
      await this.notifications.send({
        recipientId:    manager.id,
        recipientEmail: manager.email,
        type:           'leave_cancelled',
        subject:        'Leave request cancelled',
        body:           `The ${request.type} leave request has been cancelled by the employee.`,
        referenceId:    request.id,
      });
    }
  }
}
