import type { LeaveRequestRepository } from '@application/ports/LeaveRequestRepository';
import type { LeaveBalanceRepository } from '@application/ports/LeaveBalanceRepository';
import type { EmployeeRepository } from '@application/ports/EmployeeRepository';
import type { NotificationService } from '@application/ports/NotificationService';
import type { LeaveTransactionRepository } from '@application/ports/LeaveTransactionRepository';
import { ApproveLeaveRequestUseCase } from './ApproveLeaveRequest';
import { RejectLeaveRequestUseCase } from './RejectLeaveRequest';

export type SlackActionType = 'approve' | 'reject' | 'balance';

export interface SlackActionInput {
  actionType: SlackActionType;
  requestId: string | null;
  actorSlackId: string;
  actorEmployeeId: string;
}

export interface SlackActionOutput {
  outcome: 'approve_ok' | 'reject_ok' | 'balance_ok' | 'error';
  message: string;
}

export class HandleSlackActionUseCase {
  private readonly approveUseCase: ApproveLeaveRequestUseCase;
  private readonly rejectUseCase: RejectLeaveRequestUseCase;

  constructor(
    leaveRequestRepo: LeaveRequestRepository,
    leaveBalanceRepo: LeaveBalanceRepository,
    employeeRepo: EmployeeRepository,
    notifications: NotificationService,
    leaveTransactionRepo: LeaveTransactionRepository,
  ) {
    this.approveUseCase = new ApproveLeaveRequestUseCase(
      leaveRequestRepo, leaveBalanceRepo, employeeRepo, notifications, leaveTransactionRepo,
    );
    this.rejectUseCase = new RejectLeaveRequestUseCase(
      leaveRequestRepo, employeeRepo, notifications,
    );
    this.leaveBalanceRepo = leaveBalanceRepo;
  }

  private readonly leaveBalanceRepo: LeaveBalanceRepository;

  async execute(input: SlackActionInput): Promise<SlackActionOutput> {
    try {
      if (input.actionType === 'approve') {
        if (!input.requestId) return { outcome: 'error', message: 'requestId required for approve' };
        await this.approveUseCase.execute({
          requestId:  input.requestId,
          approverId: input.actorEmployeeId,
        });
        return { outcome: 'approve_ok', message: `Leave request ${input.requestId} approved.` };
      }

      if (input.actionType === 'reject') {
        if (!input.requestId) return { outcome: 'error', message: 'requestId required for reject' };
        await this.rejectUseCase.execute({
          requestId:  input.requestId,
          approverId: input.actorEmployeeId,
        });
        return { outcome: 'reject_ok', message: `Leave request ${input.requestId} rejected.` };
      }

      if (input.actionType === 'balance') {
        const balances = await this.leaveBalanceRepo.findAllByEmployee(input.actorEmployeeId);
        if (!balances.length) {
          return { outcome: 'balance_ok', message: 'No leave balances found.' };
        }
        const lines = balances.map(b => `${b.leaveType}: ${b.available} day(s) available`);
        return { outcome: 'balance_ok', message: lines.join('\n') };
      }

      return { outcome: 'error', message: `Unknown action: ${input.actionType as string}` };
    } catch (err) {
      return { outcome: 'error', message: (err as Error).message };
    }
  }
}
