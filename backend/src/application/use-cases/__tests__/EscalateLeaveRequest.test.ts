import { EscalateLeaveRequestUseCase } from '../EscalateLeaveRequest';
import { LeaveRequest } from '@domain/entities/LeaveRequest';
import { LeaveStatus } from '@domain/value-objects/LeaveStatus';
import { LeaveType } from '@domain/value-objects/LeaveType';
import type { LeaveRequestRepository } from '@application/ports/LeaveRequestRepository';
import type { EmployeeRepository, Employee } from '@application/ports/EmployeeRepository';
import type { NotificationService } from '@application/ports/NotificationService';

const skipLevel: Employee = {
  id: 'skip-1', email: 'skip@test.com', name: 'Carol',
  role: 'Manager', managerId: null, skipLevelId: null, passwordHash: 'x',
  department: null, grade: null, region: null, contractType: null,
};

function makeOldRequest(): LeaveRequest {
  const twoDaysAgo = new Date(Date.now() - 49 * 60 * 60 * 1000);
  return new LeaveRequest({
    id: 'req-old', employeeId: 'emp-1', managerId: 'mgr-1', skipLevelId: 'skip-1',
    type: LeaveType.Annual,
    startDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    endDate:   new Date(Date.now() + 9 * 24 * 60 * 60 * 1000),
    workingDays: 3, status: LeaveStatus.Pending,
    createdAt: twoDaysAgo, updatedAt: twoDaysAgo,
  });
}

describe('EscalateLeaveRequestUseCase — MAT-13', () => {
  it('escalates overdue requests and notifies skip-level manager', async () => {
    const oldRequest = makeOldRequest();

    const leaveRequestRepo: jest.Mocked<LeaveRequestRepository> = {
      findPendingOlderThan: jest.fn().mockResolvedValue([oldRequest]),
      save: jest.fn(),
      findById: jest.fn(),
      findByEmployee: jest.fn(),
      findApprovedForEmployees: jest.fn(),
    };
    const employeeRepo: jest.Mocked<EmployeeRepository> = {
      findById: jest.fn().mockResolvedValue(skipLevel),
      findByEmail: jest.fn(),
      findAll: jest.fn(),
      findByManagerId: jest.fn(), findByExternalId: jest.fn(), upsertFromHRIS: jest.fn(),
    };
    const notifications: jest.Mocked<NotificationService> = { send: jest.fn() };

    const useCase = new EscalateLeaveRequestUseCase(leaveRequestRepo, employeeRepo, notifications);
    const count = await useCase.execute();

    expect(count).toBe(1);
    expect(oldRequest.delegateId).toBe('skip-1');
    expect(leaveRequestRepo.save).toHaveBeenCalledWith(oldRequest);
    expect(notifications.send).toHaveBeenCalledWith(
      expect.objectContaining({ recipientId: 'skip-1', type: 'leave_escalated' }),
    );
  });

  it('skips requests already escalated to skip-level', async () => {
    const alreadyEscalated = makeOldRequest();
    alreadyEscalated.delegateId = 'skip-1';

    const leaveRequestRepo: jest.Mocked<LeaveRequestRepository> = {
      findPendingOlderThan: jest.fn().mockResolvedValue([alreadyEscalated]),
      save: jest.fn(),
      findById: jest.fn(),
      findByEmployee: jest.fn(),
      findApprovedForEmployees: jest.fn(),
    };
    const useCase = new EscalateLeaveRequestUseCase(
      leaveRequestRepo,
      { findById: jest.fn(), findByEmail: jest.fn(), findAll: jest.fn(), findByManagerId: jest.fn(), findByExternalId: jest.fn(), upsertFromHRIS: jest.fn() },
      { send: jest.fn() },
    );

    const count = await useCase.execute();
    expect(count).toBe(0);
  });

  it('only escalates requests older than the cutoff date', async () => {
    const leaveRequestRepo: jest.Mocked<LeaveRequestRepository> = {
      findPendingOlderThan: jest.fn().mockResolvedValue([]),
      save: jest.fn(),
      findById: jest.fn(),
      findByEmployee: jest.fn(),
      findApprovedForEmployees: jest.fn(),
    };
    const useCase = new EscalateLeaveRequestUseCase(
      leaveRequestRepo,
      { findById: jest.fn(), findByEmail: jest.fn(), findAll: jest.fn(), findByManagerId: jest.fn(), findByExternalId: jest.fn(), upsertFromHRIS: jest.fn() },
      { send: jest.fn() },
    );

    const count = await useCase.execute();
    expect(count).toBe(0);

    const cutoff = leaveRequestRepo.findPendingOlderThan.mock.calls[0][0] as Date;
    const expectedCutoff = new Date(Date.now() - 48 * 60 * 60 * 1000);
    expect(Math.abs(cutoff.getTime() - expectedCutoff.getTime())).toBeLessThan(1000);
  });
});
