import { ApproveLeaveRequestUseCase } from '../ApproveLeaveRequest';
import { LeaveRequest } from '@domain/entities/LeaveRequest';
import { LeaveBalance } from '@domain/entities/LeaveBalance';
import { LeaveStatus } from '@domain/value-objects/LeaveStatus';
import { LeaveType } from '@domain/value-objects/LeaveType';
import type { LeaveRequestRepository } from '@application/ports/LeaveRequestRepository';
import type { LeaveBalanceRepository } from '@application/ports/LeaveBalanceRepository';
import type { EmployeeRepository, Employee } from '@application/ports/EmployeeRepository';
import type { NotificationService } from '@application/ports/NotificationService';
import type { LeaveTransactionRepository } from '@application/ports/LeaveTransactionRepository';

const employee: Employee = {
  id: 'emp-1', email: 'emp@test.com', name: 'Alice',
  role: 'Employee', managerId: 'mgr-1', skipLevelId: 'skip-1', passwordHash: 'x',
  department: null, grade: null, region: null, contractType: null,
};

const now = new Date();
const pendingRequest = new LeaveRequest({
  id: 'req-1', employeeId: 'emp-1', managerId: 'mgr-1', skipLevelId: 'skip-1',
  type: LeaveType.Annual, startDate: new Date(now.getFullYear() + 1, 0, 6),
  endDate: new Date(now.getFullYear() + 1, 0, 10), workingDays: 5,
  status: LeaveStatus.Pending, createdAt: now, updatedAt: now,
});

describe('ApproveLeaveRequestUseCase — MAT-9', () => {
  it('deducts balance, transitions to Approved, and notifies employee', async () => {
    const balance = new LeaveBalance({ employeeId: 'emp-1', leaveType: LeaveType.Annual, available: 10, used: 0 });

    const leaveRequestRepo: jest.Mocked<LeaveRequestRepository> = {
      findById: jest.fn().mockResolvedValue(pendingRequest),
      save: jest.fn(),
      findByEmployee: jest.fn(),
      findPendingOlderThan: jest.fn(),
      findApprovedForEmployees: jest.fn(),
    };
    const leaveBalanceRepo: jest.Mocked<LeaveBalanceRepository> = {
      findByEmployeeAndType: jest.fn().mockResolvedValue(balance),
      findAllByEmployee: jest.fn(),
      save: jest.fn(),
    };
    const employeeRepo: jest.Mocked<EmployeeRepository> = {
      findById: jest.fn().mockResolvedValue(employee),
      findByEmail: jest.fn(),
      findAll: jest.fn(),
      findByManagerId: jest.fn(), findByExternalId: jest.fn(), upsertFromHRIS: jest.fn(),
    };
    const notifications: jest.Mocked<NotificationService> = { send: jest.fn() };
    const leaveTransactionRepo: jest.Mocked<LeaveTransactionRepository> = {
      save: jest.fn(),
      findByEmployee: jest.fn(),
    };

    const useCase = new ApproveLeaveRequestUseCase(
      leaveRequestRepo, leaveBalanceRepo, employeeRepo, notifications, leaveTransactionRepo,
    );

    await useCase.execute({ requestId: 'req-1', approverId: 'mgr-1' });

    // Balance deducted
    expect(balance.available).toBe(5);
    expect(leaveBalanceRepo.save).toHaveBeenCalledWith(balance);

    // Status transitioned
    expect(pendingRequest.status).toBe(LeaveStatus.Approved);
    expect(leaveRequestRepo.save).toHaveBeenCalledWith(pendingRequest);

    // Employee notified
    expect(notifications.send).toHaveBeenCalledWith(
      expect.objectContaining({ recipientId: 'emp-1', type: 'leave_approved' }),
    );
  });

  it('rejects when approverId does not match currentApproverId', async () => {
    const leaveRequestRepo: jest.Mocked<LeaveRequestRepository> = {
      findById: jest.fn().mockResolvedValue(pendingRequest),
      save: jest.fn(),
      findByEmployee: jest.fn(),
      findPendingOlderThan: jest.fn(),
      findApprovedForEmployees: jest.fn(),
    };
    const useCase = new ApproveLeaveRequestUseCase(
      leaveRequestRepo,
      { findByEmployeeAndType: jest.fn(), findAllByEmployee: jest.fn(), save: jest.fn() },
      { findById: jest.fn(), findByEmail: jest.fn(), findAll: jest.fn(), findByManagerId: jest.fn(), findByExternalId: jest.fn(), upsertFromHRIS: jest.fn() },
      { send: jest.fn() },
      { save: jest.fn(), findByEmployee: jest.fn() },
    );

    await expect(
      useCase.execute({ requestId: 'req-1', approverId: 'wrong-id' }),
    ).rejects.toThrow('Not authorised');
  });
});
