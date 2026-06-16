import { LeaveBalance } from '@domain/entities/LeaveBalance';
import { LeaveBalanceRepository } from '@application/ports/LeaveBalanceRepository';

export class GetLeaveBalancesUseCase {
  constructor(private readonly leaveBalanceRepo: LeaveBalanceRepository) {}

  async execute(employeeId: string): Promise<LeaveBalance[]> {
    return this.leaveBalanceRepo.findAllByEmployee(employeeId);
  }
}
