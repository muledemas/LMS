import { AdjustLeaveBalanceUseCase } from '../AdjustLeaveBalance';
import { LeaveBalance } from '@domain/entities/LeaveBalance';
import { LeaveType } from '@domain/value-objects/LeaveType';
import type { LeaveBalanceRepository } from '@application/ports/LeaveBalanceRepository';
import type { LeaveTransactionRepository } from '@application/ports/LeaveTransactionRepository';

function makeMocks(balance: LeaveBalance | null = null) {
  const leaveBalanceRepo: jest.Mocked<LeaveBalanceRepository> = {
    findByEmployeeAndType: jest.fn().mockResolvedValue(balance),
    findAllByEmployee: jest.fn(),
    save: jest.fn(),
  };
  const leaveTransactionRepo: jest.Mocked<LeaveTransactionRepository> = {
    save: jest.fn(),
    findByEmployee: jest.fn(),
  };
  return { leaveBalanceRepo, leaveTransactionRepo };
}

describe('AdjustLeaveBalanceUseCase — FR-20', () => {
  it('credits balance and logs a credit transaction on positive adjustment', async () => {
    const balance = new LeaveBalance({ employeeId: 'emp-1', leaveType: LeaveType.Annual, available: 5, used: 0 });
    const { leaveBalanceRepo, leaveTransactionRepo } = makeMocks(balance);

    await new AdjustLeaveBalanceUseCase(leaveBalanceRepo, leaveTransactionRepo).execute({
      employeeId: 'emp-1', leaveType: LeaveType.Annual, adjustmentDays: 3, reason: 'Carry-over grant',
    });

    expect(balance.available).toBe(8);
    expect(leaveBalanceRepo.save).toHaveBeenCalledWith(balance);
    expect(leaveTransactionRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'credit', days: 3, reason: 'Carry-over grant' }),
    );
  });

  it('debits balance and logs a debit transaction on negative adjustment', async () => {
    const balance = new LeaveBalance({ employeeId: 'emp-1', leaveType: LeaveType.Annual, available: 10, used: 0 });
    const { leaveBalanceRepo, leaveTransactionRepo } = makeMocks(balance);

    await new AdjustLeaveBalanceUseCase(leaveBalanceRepo, leaveTransactionRepo).execute({
      employeeId: 'emp-1', leaveType: LeaveType.Annual, adjustmentDays: -4, reason: 'Correction',
    });

    expect(balance.available).toBe(6);
    expect(leaveTransactionRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'debit', days: 4, reason: 'Correction' }),
    );
  });

  it('throws when negative adjustment exceeds available balance', async () => {
    const balance = new LeaveBalance({ employeeId: 'emp-1', leaveType: LeaveType.Annual, available: 2, used: 0 });
    const { leaveBalanceRepo, leaveTransactionRepo } = makeMocks(balance);

    await expect(
      new AdjustLeaveBalanceUseCase(leaveBalanceRepo, leaveTransactionRepo).execute({
        employeeId: 'emp-1', leaveType: LeaveType.Annual, adjustmentDays: -5, reason: 'Test',
      }),
    ).rejects.toThrow('Insufficient balance');
  });
});
