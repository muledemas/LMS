import { HandleSlackActionUseCase } from '../HandleSlackAction';
import type { LeaveRequestRepository } from '@application/ports/LeaveRequestRepository';
import type { LeaveBalanceRepository } from '@application/ports/LeaveBalanceRepository';
import type { EmployeeRepository, Employee } from '@application/ports/EmployeeRepository';
import type { NotificationService } from '@application/ports/NotificationService';
import type { LeaveTransactionRepository } from '@application/ports/LeaveTransactionRepository';
import { LeaveRequest } from '@domain/entities/LeaveRequest';
import { LeaveType } from '@domain/value-objects/LeaveType';
import { LeaveStatus } from '@domain/value-objects/LeaveStatus';
import { LeaveBalance } from '@domain/entities/LeaveBalance';
import { ApproveLeaveRequestUseCase } from '../ApproveLeaveRequest';

const pendingRequest = new LeaveRequest({
  id: 'req-1', employeeId: 'emp-1', managerId: 'mgr-1', skipLevelId: 'skip-1',
  type: LeaveType.Annual,
  startDate: new Date('2025-08-01'), endDate: new Date('2025-08-05'),
  workingDays: 5, status: LeaveStatus.Pending,
  createdAt: new Date(), updatedAt: new Date(),
});

const manager: Employee = {
  id: 'mgr-1', email: 'mgr@corp.com', name: 'Bob',
  role: 'Manager', managerId: null, skipLevelId: null, passwordHash: '',
  department: null, grade: null, region: null, contractType: null,
};

const employee: Employee = {
  id: 'emp-1', email: 'alice@corp.com', name: 'Alice',
  role: 'Employee', managerId: 'mgr-1', skipLevelId: 'skip-1', passwordHash: '',
  department: null, grade: null, region: null, contractType: null,
};

function makeMocks() {
  const leaveRequestRepo: jest.Mocked<LeaveRequestRepository> = {
    save: jest.fn(), findById: jest.fn(), findByEmployee: jest.fn(),
    findPendingOlderThan: jest.fn(), findApprovedForEmployees: jest.fn(),
  };
  const leaveBalanceRepo: jest.Mocked<LeaveBalanceRepository> = {
    findByEmployeeAndType: jest.fn(), findAllByEmployee: jest.fn(), save: jest.fn(),
  };
  const employeeRepo: jest.Mocked<EmployeeRepository> = {
    findById: jest.fn(), findByEmail: jest.fn(), findAll: jest.fn(),
    findByManagerId: jest.fn(), findByExternalId: jest.fn(), upsertFromHRIS: jest.fn(),
  };
  const notifications: jest.Mocked<NotificationService> = { send: jest.fn() };
  const leaveTransactionRepo: jest.Mocked<LeaveTransactionRepository> = {
    save: jest.fn(), findByEmployee: jest.fn(),
  };
  return { leaveRequestRepo, leaveBalanceRepo, employeeRepo, notifications, leaveTransactionRepo };
}

describe('HandleSlackActionUseCase — FR-29', () => {
  it('returns approve_ok when action is approve and request exists', async () => {
    const mocks = makeMocks();
    mocks.leaveRequestRepo.findById.mockResolvedValue(pendingRequest);
    mocks.leaveBalanceRepo.findByEmployeeAndType.mockResolvedValue(
      new LeaveBalance({ employeeId: 'emp-1', leaveType: LeaveType.Annual, available: 10, used: 0 }),
    );
    mocks.leaveBalanceRepo.save.mockResolvedValue(undefined);
    mocks.leaveTransactionRepo.save.mockResolvedValue(undefined);
    mocks.employeeRepo.findById.mockResolvedValue(employee);
    mocks.notifications.send.mockResolvedValue(undefined);

    const approveUseCase = new ApproveLeaveRequestUseCase(
      mocks.leaveRequestRepo, mocks.leaveBalanceRepo, mocks.employeeRepo,
      mocks.notifications, mocks.leaveTransactionRepo,
    );

    const useCase = new HandleSlackActionUseCase(
      mocks.leaveRequestRepo, mocks.leaveBalanceRepo, mocks.employeeRepo,
      mocks.notifications, mocks.leaveTransactionRepo,
    );

    const result = await useCase.execute({
      actionType: 'approve',
      requestId:  'req-1',
      actorSlackId: 'U_MGR',
      actorEmployeeId: 'mgr-1',
    });

    expect(result.outcome).toBe('approve_ok');
    expect(result.message).toContain('approved');
  });

  it('returns balance when action is balance', async () => {
    const mocks = makeMocks();
    mocks.leaveBalanceRepo.findAllByEmployee.mockResolvedValue([
      new LeaveBalance({ employeeId: 'emp-1', leaveType: LeaveType.Annual, available: 7, used: 3 }),
    ]);

    const useCase = new HandleSlackActionUseCase(
      mocks.leaveRequestRepo, mocks.leaveBalanceRepo, mocks.employeeRepo,
      mocks.notifications, mocks.leaveTransactionRepo,
    );

    const result = await useCase.execute({
      actionType: 'balance',
      requestId:  null,
      actorSlackId: 'U_EMP',
      actorEmployeeId: 'emp-1',
    });

    expect(result.outcome).toBe('balance_ok');
    expect(result.message).toContain('Annual');
    expect(result.message).toContain('7');
  });

  it('returns error when action is approve but request not found', async () => {
    const mocks = makeMocks();
    mocks.leaveRequestRepo.findById.mockResolvedValue(null);

    const useCase = new HandleSlackActionUseCase(
      mocks.leaveRequestRepo, mocks.leaveBalanceRepo, mocks.employeeRepo,
      mocks.notifications, mocks.leaveTransactionRepo,
    );

    const result = await useCase.execute({
      actionType: 'approve',
      requestId:  'no-such-id',
      actorSlackId: 'U_MGR',
      actorEmployeeId: 'mgr-1',
    });

    expect(result.outcome).toBe('error');
  });
});
