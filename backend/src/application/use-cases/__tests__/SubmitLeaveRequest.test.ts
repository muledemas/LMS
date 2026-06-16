import { SubmitLeaveRequestUseCase } from '../SubmitLeaveRequest';
import { LeaveType } from '@domain/value-objects/LeaveType';
import { LeaveStatus } from '@domain/value-objects/LeaveStatus';
import type { LeaveRequestRepository } from '@application/ports/LeaveRequestRepository';
import type { LeaveBalanceRepository } from '@application/ports/LeaveBalanceRepository';
import type { EmployeeRepository, Employee } from '@application/ports/EmployeeRepository';
import type { NotificationService } from '@application/ports/NotificationService';
import { LeaveBalance } from '@domain/entities/LeaveBalance';

const employee: Employee = {
  id: 'emp-1', email: 'emp@test.com', name: 'Alice',
  role: 'Employee', managerId: 'mgr-1', skipLevelId: 'skip-1', passwordHash: 'x',
};
const manager: Employee = {
  id: 'mgr-1', email: 'mgr@test.com', name: 'Bob',
  role: 'Manager', managerId: null, skipLevelId: null, passwordHash: 'x',
};

function makeBalance(available: number) {
  return new LeaveBalance({ employeeId: 'emp-1', leaveType: LeaveType.Annual, available, used: 0 });
}

function makeDeps(balanceAvailable: number) {
  const leaveRequestRepo: jest.Mocked<LeaveRequestRepository> = {
    save: jest.fn(),
    findById: jest.fn(),
    findByEmployee: jest.fn(),
    findPendingOlderThan: jest.fn(),
    findApprovedForEmployees: jest.fn(),
  };
  const leaveBalanceRepo: jest.Mocked<LeaveBalanceRepository> = {
    findByEmployeeAndType: jest.fn().mockResolvedValue(makeBalance(balanceAvailable)),
    findAllByEmployee: jest.fn(),
    save: jest.fn(),
  };
  const employeeRepo: jest.Mocked<EmployeeRepository> = {
    findById: jest.fn().mockImplementation(id =>
      id === 'emp-1' ? Promise.resolve(employee) : Promise.resolve(manager)
    ),
    findByEmail: jest.fn(),
    findAll: jest.fn(),
    findByManagerId: jest.fn(),
  };
  const notifications: jest.Mocked<NotificationService> = { send: jest.fn() };
  return { leaveRequestRepo, leaveBalanceRepo, employeeRepo, notifications };
}

const nextYear = new Date().getFullYear() + 1;
const startDate = new Date(nextYear, 0, 6);  // Mon
const endDate   = new Date(nextYear, 0, 10); // Fri  → 5 working days

describe('SubmitLeaveRequestUseCase', () => {
  // MAT-8: happy path
  it('creates a Pending request and notifies the manager (MAT-8)', async () => {
    const deps = makeDeps(10);
    const useCase = new SubmitLeaveRequestUseCase(
      deps.leaveRequestRepo, deps.leaveBalanceRepo, deps.employeeRepo, deps.notifications,
    );

    const { request } = await useCase.execute({
      employeeId: 'emp-1', type: LeaveType.Annual, startDate, endDate,
    });

    expect(request.status).toBe(LeaveStatus.Pending);
    expect(deps.leaveRequestRepo.save).toHaveBeenCalledWith(request);
    expect(deps.notifications.send).toHaveBeenCalledWith(
      expect.objectContaining({ recipientId: 'mgr-1', type: 'leave_submitted' }),
    );
  });

  // MAT-10: insufficient balance
  it('throws with current balance in message when balance is insufficient (MAT-10)', async () => {
    const deps = makeDeps(2);
    const useCase = new SubmitLeaveRequestUseCase(
      deps.leaveRequestRepo, deps.leaveBalanceRepo, deps.employeeRepo, deps.notifications,
    );

    await expect(
      useCase.execute({ employeeId: 'emp-1', type: LeaveType.Annual, startDate, endDate }),
    ).rejects.toThrow('2 day(s) available');

    expect(deps.leaveRequestRepo.save).not.toHaveBeenCalled();
    expect(deps.notifications.send).not.toHaveBeenCalled();
  });
});
