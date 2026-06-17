import { v4 as uuid } from 'uuid';
import { LeaveStatus } from '@domain/value-objects/LeaveStatus';
import { LeaveTransaction } from '@domain/entities/LeaveTransaction';
import { LeaveRequestRepository } from '@application/ports/LeaveRequestRepository';
import { LeaveBalanceRepository } from '@application/ports/LeaveBalanceRepository';
import { EmployeeRepository } from '@application/ports/EmployeeRepository';
import { NotificationService } from '@application/ports/NotificationService';
import { LeaveTransactionRepository } from '@application/ports/LeaveTransactionRepository';
import { AuditLogRepository } from '@application/ports/AuditLogRepository';
import { AuditLog } from '@domain/entities/AuditLog';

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
    private readonly leaveTransactionRepo: LeaveTransactionRepository,
    private readonly auditLogRepo?: AuditLogRepository,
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

    await this.leaveTransactionRepo.save(new LeaveTransaction({
      id:          uuid(),
      employeeId:  request.employeeId,
      leaveType:   request.type,
      kind:        'debit',
      days:        request.workingDays,
      reason:      'Leave approved',
      referenceId: request.id,
      createdAt:   new Date(),
    }));

    request.transition(LeaveStatus.Approved);
    await this.leaveRequestRepo.save(request);

    const employee = await this.employeeRepo.findById(request.employeeId);
    if (!employee) throw new Error('Employee not found');

    // FR-05: notify employee (best-effort — SMTP failure must not block the approval)
    void this.notifications.send({
      recipientId:    employee.id,
      recipientEmail: employee.email,
      type:           'leave_approved',
      subject:        'Your leave request has been approved',
      body:           `Your ${request.type} leave request from ${request.startDate.toDateString()} to ${request.endDate.toDateString()} has been approved.`,
      referenceId:    request.id,
    }).catch(err => console.error('[notifications] leave_approved failed:', (err as Error).message));

    void this.auditLogRepo?.save(new AuditLog({
      id: uuid(), actorId: input.approverId, action: 'leave_approved',
      entityType: 'LeaveRequest', entityId: request.id,
      metadata: { employeeId: request.employeeId, leaveType: request.type },
      createdAt: new Date(),
    }));
  }
}
