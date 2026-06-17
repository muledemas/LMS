import { CheckTeamCoverageUseCase } from '../CheckTeamCoverage';
import { LeaveRequest } from '@domain/entities/LeaveRequest';
import { LeaveStatus } from '@domain/value-objects/LeaveStatus';
import { LeaveType } from '@domain/value-objects/LeaveType';
import type { EmployeeRepository, Employee } from '@application/ports/EmployeeRepository';
import type { LeaveRequestRepository } from '@application/ports/LeaveRequestRepository';

const nullGroups = { department: null, grade: null, region: null, contractType: null };
const requester: Employee = {
  id: 'emp-1', email: 'a@t.com', name: 'Alice',
  role: 'Employee', managerId: 'mgr-1', skipLevelId: 'skip-1', passwordHash: 'x', ...nullGroups,
};
const teamMates: Employee[] = [
  { id: 'emp-2', email: 'b@t.com', name: 'Bob',   role: 'Employee', managerId: 'mgr-1', skipLevelId: 'skip-1', passwordHash: 'x', ...nullGroups },
  { id: 'emp-3', email: 'c@t.com', name: 'Carol', role: 'Employee', managerId: 'mgr-1', skipLevelId: 'skip-1', passwordHash: 'x', ...nullGroups },
  { id: 'emp-4', email: 'd@t.com', name: 'Dave',  role: 'Employee', managerId: 'mgr-1', skipLevelId: 'skip-1', passwordHash: 'x', ...nullGroups },
];

function makeApprovedLeave(employeeId: string, start: string, end: string): LeaveRequest {
  return new LeaveRequest({
    id: `req-${employeeId}`, employeeId, managerId: 'mgr-1', skipLevelId: 'skip-1',
    type: LeaveType.Annual, startDate: new Date(start), endDate: new Date(end),
    workingDays: 3, status: LeaveStatus.Approved, createdAt: new Date(), updatedAt: new Date(),
  });
}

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

describe('CheckTeamCoverageUseCase — FR-15', () => {
  // Team of 4 (emp-1 + 3 team-mates). If 3 are on leave, coverage = 25%.
  it('reports wouldViolate=true when adding the proposed leave drops coverage below threshold', async () => {
    const { employeeRepo, leaveRequestRepo } = makeMocks();
    employeeRepo.findById.mockResolvedValue(requester);
    // full team = requester + 3 team-mates = 4
    employeeRepo.findByManagerId.mockResolvedValue([requester, ...teamMates]);
    // emp-2, emp-3 already on leave on 2025-06-02 (Monday)
    leaveRequestRepo.findApprovedForEmployees.mockResolvedValue([
      makeApprovedLeave('emp-2', '2025-06-02', '2025-06-06'),
      makeApprovedLeave('emp-3', '2025-06-02', '2025-06-06'),
    ]);

    const useCase = new CheckTeamCoverageUseCase(employeeRepo, leaveRequestRepo);
    const result  = await useCase.execute({
      employeeId: 'emp-1',
      startDate:  new Date('2025-06-02'),
      endDate:    new Date('2025-06-06'),
      threshold:  50,
    });

    // 2 already out + 1 proposed = 3 out of 4 → 25% coverage < 50% threshold
    expect(result.wouldViolate).toBe(true);
    expect(result.minCoverage).toBeLessThan(50);
    expect(result.conflictDates.length).toBeGreaterThan(0);
  });

  it('reports wouldViolate=false when coverage stays above threshold', async () => {
    const { employeeRepo, leaveRequestRepo } = makeMocks();
    employeeRepo.findById.mockResolvedValue(requester);
    employeeRepo.findByManagerId.mockResolvedValue([requester, ...teamMates]);
    // nobody else on leave
    leaveRequestRepo.findApprovedForEmployees.mockResolvedValue([]);

    const useCase = new CheckTeamCoverageUseCase(employeeRepo, leaveRequestRepo);
    const result  = await useCase.execute({
      employeeId: 'emp-1',
      startDate:  new Date('2025-06-02'),
      endDate:    new Date('2025-06-06'),
      threshold:  50,
    });

    // 0 already out + 1 proposed = 1 out of 4 → 75% coverage > 50% threshold
    expect(result.wouldViolate).toBe(false);
    expect(result.conflictDates).toHaveLength(0);
  });

  it('defaults threshold to 50% when not specified', async () => {
    const { employeeRepo, leaveRequestRepo } = makeMocks();
    employeeRepo.findById.mockResolvedValue(requester);
    employeeRepo.findByManagerId.mockResolvedValue([requester, ...teamMates]);
    leaveRequestRepo.findApprovedForEmployees.mockResolvedValue([]);

    const useCase = new CheckTeamCoverageUseCase(employeeRepo, leaveRequestRepo);
    const result  = await useCase.execute({
      employeeId: 'emp-1',
      startDate:  new Date('2025-06-02'),
      endDate:    new Date('2025-06-06'),
    });

    expect(result.threshold).toBe(50);
    expect(result.wouldViolate).toBe(false);
  });
});
