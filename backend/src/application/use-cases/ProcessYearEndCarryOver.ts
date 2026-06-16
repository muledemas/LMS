import { v4 as uuid } from 'uuid';
import { LeaveTransaction } from '@domain/entities/LeaveTransaction';
import { AccrualPolicyRepository } from '@application/ports/AccrualPolicyRepository';
import { EmployeeRepository } from '@application/ports/EmployeeRepository';
import { LeaveBalanceRepository } from '@application/ports/LeaveBalanceRepository';
import { LeaveTransactionRepository } from '@application/ports/LeaveTransactionRepository';

export class ProcessYearEndCarryOverUseCase {
  constructor(
    private readonly accrualPolicyRepo: AccrualPolicyRepository,
    private readonly employeeRepo: EmployeeRepository,
    private readonly leaveBalanceRepo: LeaveBalanceRepository,
    private readonly leaveTransactionRepo: LeaveTransactionRepository,
  ) {}

  async execute(asOf: Date = new Date()): Promise<void> {
    const allPolicies = await this.accrualPolicyRepo.findAllActive();
    const capped = allPolicies.filter(p => p.carryOverMax !== null);
    if (capped.length === 0) return;

    const employees = await this.employeeRepo.findAll();

    for (const policy of capped) {
      for (const employee of employees) {
        const balance = await this.leaveBalanceRepo.findByEmployeeAndType(
          employee.id, policy.leaveType,
        );
        if (!balance) continue;

        const lost = balance.cap(policy.carryOverMax!);
        if (lost > 0) {
          await this.leaveBalanceRepo.save(balance);
          await this.leaveTransactionRepo.save(new LeaveTransaction({
            id:          uuid(),
            employeeId:  employee.id,
            leaveType:   policy.leaveType,
            kind:        'debit',
            days:        lost,
            reason:      'Year-end carry-over cap applied',
            referenceId: policy.id,
            createdAt:   asOf,
          }));
        }
      }
    }
  }
}
