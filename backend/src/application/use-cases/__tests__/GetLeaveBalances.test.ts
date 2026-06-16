import { GetLeaveBalancesUseCase } from '../GetLeaveBalances';
import { LeaveBalance } from '@domain/entities/LeaveBalance';
import { LeaveType } from '@domain/value-objects/LeaveType';
import type { LeaveBalanceRepository } from '@application/ports/LeaveBalanceRepository';

describe('GetLeaveBalancesUseCase — FR-09', () => {
  it('returns all balances for an employee', async () => {
    const annual = new LeaveBalance({ employeeId: 'emp-1', leaveType: LeaveType.Annual, available: 10, used: 2 });
    const sick   = new LeaveBalance({ employeeId: 'emp-1', leaveType: LeaveType.Sick,   available: 5,  used: 0 });

    const leaveBalanceRepo: jest.Mocked<LeaveBalanceRepository> = {
      findByEmployeeAndType: jest.fn(),
      findAllByEmployee: jest.fn().mockResolvedValue([annual, sick]),
      save: jest.fn(),
    };

    const useCase = new GetLeaveBalancesUseCase(leaveBalanceRepo);
    const result  = await useCase.execute('emp-1');

    expect(leaveBalanceRepo.findAllByEmployee).toHaveBeenCalledWith('emp-1');
    expect(result).toHaveLength(2);
    expect(result[0].leaveType).toBe(LeaveType.Annual);
    expect(result[1].leaveType).toBe(LeaveType.Sick);
  });

  it('returns empty array when employee has no balances', async () => {
    const leaveBalanceRepo: jest.Mocked<LeaveBalanceRepository> = {
      findByEmployeeAndType: jest.fn(),
      findAllByEmployee: jest.fn().mockResolvedValue([]),
      save: jest.fn(),
    };

    const useCase = new GetLeaveBalancesUseCase(leaveBalanceRepo);
    const result  = await useCase.execute('emp-1');

    expect(result).toEqual([]);
  });
});
