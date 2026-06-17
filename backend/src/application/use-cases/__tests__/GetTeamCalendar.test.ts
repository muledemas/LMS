import { GetTeamCalendarUseCase } from '../GetTeamCalendar';
import { LeaveRequest } from '@domain/entities/LeaveRequest';
import { LeaveStatus } from '@domain/value-objects/LeaveStatus';
import { LeaveType } from '@domain/value-objects/LeaveType';
import type { EmployeeRepository, Employee } from '@application/ports/EmployeeRepository';
import type { LeaveRequestRepository } from '@application/ports/LeaveRequestRepository';

const emp1: Employee = {
  id: 'emp-1', email: 'a@t.com', name: 'Alice',
  role: 'Employee', managerId: 'mgr-1', skipLevelId: 'skip-1', passwordHash: 'x',
  department: null, grade: null, region: null, contractType: null,
};
const emp2: Employee = {
  id: 'emp-2', email: 'b@t.com', name: 'Charlie',
  role: 'Employee', managerId: 'mgr-1', skipLevelId: 'skip-1', passwordHash: 'x',
  department: null, grade: null, region: null, contractType: null,
};

const approvedLeave = new LeaveRequest({
  id: 'req-1', employeeId: 'emp-1', managerId: 'mgr-1', skipLevelId: 'skip-1',
  type: LeaveType.Annual,
  startDate: new Date('2025-06-02'), endDate: new Date('2025-06-06'),
  workingDays: 5, status: LeaveStatus.Approved,
  createdAt: new Date(), updatedAt: new Date(),
});

function makeMocks() {
  const employeeRepo: jest.Mocked<EmployeeRepository> = {
    findById: jest.fn(), findByEmail: jest.fn(), findAll: jest.fn(), findByManagerId: jest.fn(), findByExternalId: jest.fn(), upsertFromHRIS: jest.fn(),
  };
  const leaveRequestRepo: jest.Mocked<LeaveRequestRepository> = {
    save: jest.fn(), findById: jest.fn(), findByEmployee: jest.fn(),
    findPendingOlderThan: jest.fn(), findApprovedForEmployees: jest.fn(),
  };
  return { employeeRepo, leaveRequestRepo };
}

describe('GetTeamCalendarUseCase — FR-14', () => {
  it('returns approved leaves for direct reports, enriched with employee name', async () => {
    const { employeeRepo, leaveRequestRepo } = makeMocks();
    employeeRepo.findByManagerId.mockResolvedValue([emp1, emp2]);
    leaveRequestRepo.findApprovedForEmployees.mockResolvedValue([approvedLeave]);

    const useCase = new GetTeamCalendarUseCase(employeeRepo, leaveRequestRepo);
    const result  = await useCase.execute({
      managerId: 'mgr-1',
      from: new Date('2025-06-01'),
      to:   new Date('2025-06-30'),
    });

    expect(result).toHaveLength(1);
    expect(result[0].employeeId).toBe('emp-1');
    expect(result[0].employeeName).toBe('Alice');
    expect(result[0].leaveType).toBe(LeaveType.Annual);
    expect(leaveRequestRepo.findApprovedForEmployees).toHaveBeenCalledWith(
      ['emp-1', 'emp-2'], expect.any(Date), expect.any(Date),
    );
  });

  it('returns empty array when manager has no direct reports', async () => {
    const { employeeRepo, leaveRequestRepo } = makeMocks();
    employeeRepo.findByManagerId.mockResolvedValue([]);

    const useCase = new GetTeamCalendarUseCase(employeeRepo, leaveRequestRepo);
    const result  = await useCase.execute({
      managerId: 'mgr-1', from: new Date('2025-06-01'), to: new Date('2025-06-30'),
    });

    expect(result).toEqual([]);
    expect(leaveRequestRepo.findApprovedForEmployees).not.toHaveBeenCalled();
  });

  it('excludes leaves from employees not in the direct-report list', async () => {
    const { employeeRepo, leaveRequestRepo } = makeMocks();
    employeeRepo.findByManagerId.mockResolvedValue([emp1]);
    // repo correctly filters — returns only emp-1's leave
    leaveRequestRepo.findApprovedForEmployees.mockResolvedValue([approvedLeave]);

    const useCase = new GetTeamCalendarUseCase(employeeRepo, leaveRequestRepo);
    const result  = await useCase.execute({
      managerId: 'mgr-1', from: new Date('2025-06-01'), to: new Date('2025-06-30'),
    });

    expect(leaveRequestRepo.findApprovedForEmployees).toHaveBeenCalledWith(
      ['emp-1'], expect.any(Date), expect.any(Date),
    );
    expect(result).toHaveLength(1);
  });
});
