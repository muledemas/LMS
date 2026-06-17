import { ProcessYearEndCarryOverUseCase } from '../ProcessYearEndCarryOver';
import { AccrualPolicy } from '@domain/entities/AccrualPolicy';
import { LeaveBalance } from '@domain/entities/LeaveBalance';
import { LeaveType } from '@domain/value-objects/LeaveType';
import type { AccrualPolicyRepository } from '@application/ports/AccrualPolicyRepository';
import type { LeaveBalanceRepository } from '@application/ports/LeaveBalanceRepository';
import type { LeaveTransactionRepository } from '@application/ports/LeaveTransactionRepository';
import type { EmployeeRepository, Employee } from '@application/ports/EmployeeRepository';

const emp: Employee = {
  id: 'emp-1', email: 'e@e.com', name: 'Alice',
  role: 'Employee', managerId: 'mgr-1', skipLevelId: null, passwordHash: 'x',
  department: null, grade: null, region: null, contractType: null,
};

const policyWithCap = new AccrualPolicy({
  id: 'pol-1', leaveType: LeaveType.Annual, accrualType: 'monthly',
  amountDays: 1.5, carryOverMax: 5, effectiveFrom: new Date('2024-01-01'), active: true,
});

const policyNoCap = new AccrualPolicy({
  id: 'pol-2', leaveType: LeaveType.Sick, accrualType: 'monthly',
  amountDays: 1, carryOverMax: null, effectiveFrom: new Date('2024-01-01'), active: true,
});

function makeMocks() {
  const accrualPolicyRepo: jest.Mocked<AccrualPolicyRepository> = {
    findAllActive: jest.fn(),
    findByLeaveType: jest.fn(),
    save: jest.fn(),
  };
  const employeeRepo: jest.Mocked<EmployeeRepository> = {
    findById: jest.fn(),
    findByEmail: jest.fn(),
    findAll: jest.fn(),
    findByManagerId: jest.fn(), findByExternalId: jest.fn(), upsertFromHRIS: jest.fn(),
  };
  const leaveBalanceRepo: jest.Mocked<LeaveBalanceRepository> = {
    findByEmployeeAndType: jest.fn(),
    findAllByEmployee: jest.fn(),
    save: jest.fn(),
  };
  const leaveTransactionRepo: jest.Mocked<LeaveTransactionRepository> = {
    save: jest.fn(),
    findByEmployee: jest.fn(),
  };
  return { accrualPolicyRepo, employeeRepo, leaveBalanceRepo, leaveTransactionRepo };
}

describe('ProcessYearEndCarryOverUseCase — FR-12', () => {
  it('truncates balance to carryOverMax and logs a debit when over the cap', async () => {
    const { accrualPolicyRepo, employeeRepo, leaveBalanceRepo, leaveTransactionRepo } = makeMocks();
    const balance = new LeaveBalance({ employeeId: 'emp-1', leaveType: LeaveType.Annual, available: 8, used: 0 });

    accrualPolicyRepo.findAllActive.mockResolvedValue([policyWithCap]);
    employeeRepo.findAll.mockResolvedValue([emp]);
    leaveBalanceRepo.findByEmployeeAndType.mockResolvedValue(balance);
    leaveBalanceRepo.save.mockResolvedValue(undefined);
    leaveTransactionRepo.save.mockResolvedValue(undefined);

    const useCase = new ProcessYearEndCarryOverUseCase(
      accrualPolicyRepo, employeeRepo, leaveBalanceRepo, leaveTransactionRepo,
    );
    await useCase.execute();

    expect(balance.available).toBe(5);
    expect(leaveBalanceRepo.save).toHaveBeenCalledWith(balance);
    expect(leaveTransactionRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'debit', days: 3, reason: expect.stringContaining('carry-over') }),
    );
  });

  it('leaves balance unchanged and logs nothing when under the cap', async () => {
    const { accrualPolicyRepo, employeeRepo, leaveBalanceRepo, leaveTransactionRepo } = makeMocks();
    const balance = new LeaveBalance({ employeeId: 'emp-1', leaveType: LeaveType.Annual, available: 3, used: 0 });

    accrualPolicyRepo.findAllActive.mockResolvedValue([policyWithCap]);
    employeeRepo.findAll.mockResolvedValue([emp]);
    leaveBalanceRepo.findByEmployeeAndType.mockResolvedValue(balance);

    const useCase = new ProcessYearEndCarryOverUseCase(
      accrualPolicyRepo, employeeRepo, leaveBalanceRepo, leaveTransactionRepo,
    );
    await useCase.execute();

    expect(balance.available).toBe(3);
    expect(leaveBalanceRepo.save).not.toHaveBeenCalled();
    expect(leaveTransactionRepo.save).not.toHaveBeenCalled();
  });

  it('skips policies with no carryOverMax (unlimited carry-over)', async () => {
    const { accrualPolicyRepo, employeeRepo, leaveBalanceRepo, leaveTransactionRepo } = makeMocks();

    accrualPolicyRepo.findAllActive.mockResolvedValue([policyNoCap]);
    employeeRepo.findAll.mockResolvedValue([emp]);

    const useCase = new ProcessYearEndCarryOverUseCase(
      accrualPolicyRepo, employeeRepo, leaveBalanceRepo, leaveTransactionRepo,
    );
    await useCase.execute();

    expect(leaveBalanceRepo.findByEmployeeAndType).not.toHaveBeenCalled();
    expect(leaveBalanceRepo.save).not.toHaveBeenCalled();
  });
});
