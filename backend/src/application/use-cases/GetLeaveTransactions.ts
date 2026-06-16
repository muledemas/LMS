import { LeaveTransaction } from '@domain/entities/LeaveTransaction';
import { LeaveTransactionRepository } from '@application/ports/LeaveTransactionRepository';

export class GetLeaveTransactionsUseCase {
  constructor(private readonly leaveTransactionRepo: LeaveTransactionRepository) {}

  async execute(employeeId: string): Promise<LeaveTransaction[]> {
    return this.leaveTransactionRepo.findByEmployee(employeeId);
  }
}
