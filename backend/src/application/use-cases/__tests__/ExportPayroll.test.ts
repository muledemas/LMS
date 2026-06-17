import { ExportPayrollUseCase } from '../ExportPayroll';
import { LeaveRequest } from '@domain/entities/LeaveRequest';
import { LeaveType } from '@domain/value-objects/LeaveType';
import { LeaveStatus } from '@domain/value-objects/LeaveStatus';
import type { LeaveRequestRepository } from '@application/ports/LeaveRequestRepository';
import type { EmployeeRepository, Employee } from '@application/ports/EmployeeRepository';

function makeLeaveRequest(id: string, employeeId: string): LeaveRequest {
  return new LeaveRequest({
    id, employeeId, managerId: 'mgr-1', skipLevelId: 'skip-1',
    type: LeaveType.Unpaid,
    startDate: new Date('2025-07-01'), endDate: new Date('2025-07-05'),
    workingDays: 5, status: LeaveStatus.Approved,
    createdAt: new Date(), updatedAt: new Date(),
  });
}

const emp1: Employee = {
  id: 'emp-1', email: 'alice@corp.com', name: 'Alice',
  role: 'Employee', managerId: null, skipLevelId: null, passwordHash: '',
  department: 'Engineering', grade: null, region: null, contractType: null,
};

function makeMocks() {
  const leaveRequestRepo: jest.Mocked<LeaveRequestRepository> = {
    save: jest.fn(), findById: jest.fn(), findByEmployee: jest.fn(),
    findPendingOlderThan: jest.fn(), findApprovedForEmployees: jest.fn(),
  };
  const employeeRepo: jest.Mocked<EmployeeRepository> = {
    findById: jest.fn(), findByEmail: jest.fn(), findAll: jest.fn(),
    findByManagerId: jest.fn(), findByExternalId: jest.fn(), upsertFromHRIS: jest.fn(),
  };
  return { leaveRequestRepo, employeeRepo };
}

describe('ExportPayrollUseCase — FR-28', () => {
  it('returns a CSV buffer with one row per approved Unpaid leave record', async () => {
    const { leaveRequestRepo, employeeRepo } = makeMocks();
    leaveRequestRepo.findApprovedForEmployees.mockResolvedValue([
      makeLeaveRequest('req-1', 'emp-1'),
    ]);
    employeeRepo.findAll.mockResolvedValue([emp1]);
    employeeRepo.findById.mockResolvedValue(emp1);

    const useCase = new ExportPayrollUseCase(leaveRequestRepo, employeeRepo);
    const buffer = await useCase.execute({
      from: new Date('2025-07-01'),
      to:   new Date('2025-07-31'),
      format: 'csv',
    });

    const csv = buffer.toString('utf8');
    const lines = csv.trim().split('\n');
    expect(lines[0]).toContain('Employee ID');
    expect(lines[0]).toContain('Working Days');
    expect(lines[0]).toContain('Unpaid');
    expect(lines).toHaveLength(2);
    expect(lines[1]).toContain('emp-1');
  });

  it('returns empty CSV (header only) when no Unpaid leave in range', async () => {
    const { leaveRequestRepo, employeeRepo } = makeMocks();
    leaveRequestRepo.findApprovedForEmployees.mockResolvedValue([]);
    employeeRepo.findAll.mockResolvedValue([emp1]);

    const useCase = new ExportPayrollUseCase(leaveRequestRepo, employeeRepo);
    const buffer = await useCase.execute({
      from: new Date('2025-07-01'), to: new Date('2025-07-31'), format: 'csv',
    });

    const lines = buffer.toString('utf8').trim().split('\n');
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('Employee ID');
  });
});
