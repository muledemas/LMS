import { ProcessMonthlyAccrualUseCase } from '../ProcessMonthlyAccrual';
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
  department: 'Engineering', grade: null, region: null, contractType: null,
};

const monthlyPolicy = new AccrualPolicy({
  id: 'pol-1', leaveType: LeaveType.Annual, accrualType: 'monthly',
  amountDays: 1.5, carryOverMax: null, effectiveFrom: new Date('2024-01-01'), active: true,
});

const annualPolicy = new AccrualPolicy({
  id: 'pol-2', leaveType: LeaveType.Annual, accrualType: 'annual_grant',
  amountDays: 20, carryOverMax: null, effectiveFrom: new Date('2024-01-01'), active: true,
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

describe('ProcessMonthlyAccrualUseCase — MAT-11', () => {
  it('credits amountDays to all employees for each active monthly policy', async () => {
    const { accrualPolicyRepo, employeeRepo, leaveBalanceRepo, leaveTransactionRepo } = makeMocks();
    const balance = new LeaveBalance({ employeeId: 'emp-1', leaveType: LeaveType.Annual, available: 0, used: 0 });

    accrualPolicyRepo.findAllActive.mockResolvedValue([monthlyPolicy]);
    employeeRepo.findAll.mockResolvedValue([emp]);
    leaveBalanceRepo.findByEmployeeAndType.mockResolvedValue(balance);
    leaveBalanceRepo.save.mockResolvedValue(undefined);
    leaveTransactionRepo.save.mockResolvedValue(undefined);

    const useCase = new ProcessMonthlyAccrualUseCase(
      accrualPolicyRepo, employeeRepo, leaveBalanceRepo, leaveTransactionRepo,
    );
    await useCase.execute(new Date('2025-02-01'));

    expect(balance.available).toBe(1.5);
    expect(leaveBalanceRepo.save).toHaveBeenCalledWith(balance);
    expect(leaveTransactionRepo.save).toHaveBeenCalledTimes(1);
    expect(leaveTransactionRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({ employeeId: 'emp-1', kind: 'credit', days: 1.5, leaveType: LeaveType.Annual }),
    );
  });

  it('skips annual_grant policies (only processes monthly)', async () => {
    const { accrualPolicyRepo, employeeRepo, leaveBalanceRepo, leaveTransactionRepo } = makeMocks();

    accrualPolicyRepo.findAllActive.mockResolvedValue([annualPolicy]);
    employeeRepo.findAll.mockResolvedValue([emp]);

    const useCase = new ProcessMonthlyAccrualUseCase(
      accrualPolicyRepo, employeeRepo, leaveBalanceRepo, leaveTransactionRepo,
    );
    await useCase.execute(new Date('2025-02-01'));

    expect(leaveBalanceRepo.save).not.toHaveBeenCalled();
    expect(leaveTransactionRepo.save).not.toHaveBeenCalled();
  });

  it('creates a new zero balance for employees with no existing record', async () => {
    const { accrualPolicyRepo, employeeRepo, leaveBalanceRepo, leaveTransactionRepo } = makeMocks();

    accrualPolicyRepo.findAllActive.mockResolvedValue([monthlyPolicy]);
    employeeRepo.findAll.mockResolvedValue([emp]);
    leaveBalanceRepo.findByEmployeeAndType.mockResolvedValue(null);
    leaveBalanceRepo.save.mockResolvedValue(undefined);
    leaveTransactionRepo.save.mockResolvedValue(undefined);

    const useCase = new ProcessMonthlyAccrualUseCase(
      accrualPolicyRepo, employeeRepo, leaveBalanceRepo, leaveTransactionRepo,
    );
    await useCase.execute(new Date('2025-02-01'));

    const savedBalance = leaveBalanceRepo.save.mock.calls[0][0] as LeaveBalance;
    expect(savedBalance.employeeId).toBe('emp-1');
    expect(savedBalance.available).toBe(1.5);
    expect(savedBalance.used).toBe(0);
  });

  it('skips policies not yet effective', async () => {
    const { accrualPolicyRepo, employeeRepo, leaveBalanceRepo, leaveTransactionRepo } = makeMocks();
    const futurePolicy = new AccrualPolicy({
      id: 'pol-3', leaveType: LeaveType.Annual, accrualType: 'monthly',
      amountDays: 1.5, carryOverMax: null, effectiveFrom: new Date('2030-01-01'), active: true,
    });

    accrualPolicyRepo.findAllActive.mockResolvedValue([futurePolicy]);
    employeeRepo.findAll.mockResolvedValue([emp]);

    const useCase = new ProcessMonthlyAccrualUseCase(
      accrualPolicyRepo, employeeRepo, leaveBalanceRepo, leaveTransactionRepo,
    );
    await useCase.execute(new Date('2025-02-01'));

    expect(leaveBalanceRepo.save).not.toHaveBeenCalled();
  });

  it('skips employees whose group does not match policy scope (FR-19)', async () => {
    const { accrualPolicyRepo, employeeRepo, leaveBalanceRepo, leaveTransactionRepo } = makeMocks();
    const scopedPolicy = new AccrualPolicy({
      id: 'pol-4', leaveType: LeaveType.Annual, accrualType: 'monthly',
      amountDays: 1.5, carryOverMax: null, effectiveFrom: new Date('2024-01-01'), active: true,
      scopeDepartment: 'Finance',
    });

    accrualPolicyRepo.findAllActive.mockResolvedValue([scopedPolicy]);
    // emp has department='Engineering', policy requires 'Finance' — should be skipped
    employeeRepo.findAll.mockResolvedValue([emp]);

    const useCase = new ProcessMonthlyAccrualUseCase(
      accrualPolicyRepo, employeeRepo, leaveBalanceRepo, leaveTransactionRepo,
    );
    await useCase.execute(new Date('2025-02-01'));

    expect(leaveBalanceRepo.save).not.toHaveBeenCalled();
  });

  it('credits all employees when policy has no scope constraint', async () => {
    const { accrualPolicyRepo, employeeRepo, leaveBalanceRepo, leaveTransactionRepo } = makeMocks();
    const unscopedPolicy = new AccrualPolicy({
      id: 'pol-5', leaveType: LeaveType.Annual, accrualType: 'monthly',
      amountDays: 1.5, carryOverMax: null, effectiveFrom: new Date('2024-01-01'), active: true,
    });
    const balance = new LeaveBalance({ employeeId: 'emp-1', leaveType: LeaveType.Annual, available: 0, used: 0 });

    accrualPolicyRepo.findAllActive.mockResolvedValue([unscopedPolicy]);
    employeeRepo.findAll.mockResolvedValue([emp]);
    leaveBalanceRepo.findByEmployeeAndType.mockResolvedValue(balance);
    leaveBalanceRepo.save.mockResolvedValue(undefined);
    leaveTransactionRepo.save.mockResolvedValue(undefined);

    const useCase = new ProcessMonthlyAccrualUseCase(
      accrualPolicyRepo, employeeRepo, leaveBalanceRepo, leaveTransactionRepo,
    );
    await useCase.execute(new Date('2025-02-01'));

    expect(leaveBalanceRepo.save).toHaveBeenCalledTimes(1);
  });
});
