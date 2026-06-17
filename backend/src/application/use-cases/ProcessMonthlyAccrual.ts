import { v4 as uuid } from 'uuid';
import { LeaveBalance } from '@domain/entities/LeaveBalance';
import { LeaveTransaction } from '@domain/entities/LeaveTransaction';
import { AccrualPolicyRepository } from '@application/ports/AccrualPolicyRepository';
import { EmployeeRepository } from '@application/ports/EmployeeRepository';
import { LeaveBalanceRepository } from '@application/ports/LeaveBalanceRepository';
import { LeaveTransactionRepository } from '@application/ports/LeaveTransactionRepository';

export class ProcessMonthlyAccrualUseCase {
  constructor(
    private readonly accrualPolicyRepo: AccrualPolicyRepository,
    private readonly employeeRepo: EmployeeRepository,
    private readonly leaveBalanceRepo: LeaveBalanceRepository,
    private readonly leaveTransactionRepo: LeaveTransactionRepository,
  ) {}

  async execute(asOf: Date = new Date()): Promise<void> {
    const allPolicies = await this.accrualPolicyRepo.findAllActive();
    const monthly = allPolicies.filter(
      p => p.accrualType === 'monthly' && p.isEffective(asOf),
    );
    if (monthly.length === 0) return;

    const employees = await this.employeeRepo.findAll();

    for (const policy of monthly) {
      for (const employee of employees) {
        if (policy.scopeDepartment && employee.department !== policy.scopeDepartment) continue;
        if (policy.scopeGrade      && employee.grade      !== policy.scopeGrade)      continue;
        if (policy.scopeRegion     && employee.region     !== policy.scopeRegion)     continue;
        if (policy.scopeContractType && employee.contractType !== policy.scopeContractType) continue;

        let balance = await this.leaveBalanceRepo.findByEmployeeAndType(
          employee.id, policy.leaveType,
        );
        if (!balance) {
          balance = new LeaveBalance({
            employeeId: employee.id,
            leaveType:  policy.leaveType,
            available:  0,
            used:       0,
          });
        }
        balance.credit(policy.amountDays);
        await this.leaveBalanceRepo.save(balance);

        await this.leaveTransactionRepo.save(new LeaveTransaction({
          id:          uuid(),
          employeeId:  employee.id,
          leaveType:   policy.leaveType,
          kind:        'credit',
          days:        policy.amountDays,
          reason:      'Monthly accrual',
          referenceId: policy.id,
          createdAt:   asOf,
        }));
      }
    }
  }
}
