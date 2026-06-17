import { SyncHRISEmployeesUseCase } from '../SyncHRISEmployees';
import type { EmployeeRepository, Employee } from '@application/ports/EmployeeRepository';
import type { HRISEmployee } from '@domain/entities/HRISEmployee';
import type { AuditLogRepository } from '@application/ports/AuditLogRepository';

function makeMocks() {
  const employeeRepo: jest.Mocked<EmployeeRepository> = {
    findById: jest.fn(), findByEmail: jest.fn(), findAll: jest.fn(),
    findByManagerId: jest.fn(), findByExternalId: jest.fn(), upsertFromHRIS: jest.fn(),
  };
  const auditLogRepo: jest.Mocked<AuditLogRepository> = {
    save: jest.fn(), findAll: jest.fn(),
  };
  return { employeeRepo, auditLogRepo };
}

const upsertedEmployee: Employee = {
  id: 'emp-1', email: 'alice@corp.com', name: 'Alice',
  role: 'Employee', managerId: null, skipLevelId: null, passwordHash: '',
  department: 'Engineering', grade: null, region: null, contractType: null, externalId: 'hris-1',
};

const payload: HRISEmployee[] = [
  {
    externalId: 'hris-1', email: 'alice@corp.com', name: 'Alice', role: 'Employee',
    department: 'Engineering', grade: null, region: null, contractType: null,
    managerExternalId: null,
  },
  {
    externalId: 'hris-2', email: 'bob@corp.com', name: 'Bob', role: 'Manager',
    department: 'Engineering', grade: null, region: null, contractType: null,
    managerExternalId: null,
  },
];

describe('SyncHRISEmployeesUseCase — FR-27', () => {
  it('upserts each employee record from the HRIS payload', async () => {
    const { employeeRepo, auditLogRepo } = makeMocks();
    employeeRepo.upsertFromHRIS.mockResolvedValue(upsertedEmployee);
    employeeRepo.findByExternalId.mockResolvedValue(null);

    const useCase = new SyncHRISEmployeesUseCase(employeeRepo, auditLogRepo);
    const result = await useCase.execute(payload);

    expect(employeeRepo.upsertFromHRIS).toHaveBeenCalledTimes(2);
    expect(result.upserted).toBe(2);
    expect(result.errors).toHaveLength(0);
  });

  it('continues syncing and records error when one record fails', async () => {
    const { employeeRepo, auditLogRepo } = makeMocks();
    employeeRepo.upsertFromHRIS
      .mockResolvedValueOnce(upsertedEmployee)
      .mockRejectedValueOnce(new Error('duplicate email'));
    employeeRepo.findByExternalId.mockResolvedValue(null);

    const useCase = new SyncHRISEmployeesUseCase(employeeRepo, auditLogRepo);
    const result = await useCase.execute(payload);

    expect(result.upserted).toBe(1);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toContain('hris-2');
  });

  it('resolves managerId by looking up manager externalId', async () => {
    const { employeeRepo, auditLogRepo } = makeMocks();
    const managerEmployee: Employee = { ...upsertedEmployee, id: 'mgr-id', externalId: 'hris-mgr' };
    const reportPayload: HRISEmployee[] = [
      {
        externalId: 'hris-report', email: 'report@corp.com', name: 'Carol',
        role: 'Employee', department: null, grade: null, region: null, contractType: null,
        managerExternalId: 'hris-mgr',
      },
    ];
    employeeRepo.findByExternalId.mockResolvedValue(managerEmployee);
    employeeRepo.upsertFromHRIS.mockResolvedValue(upsertedEmployee);

    const useCase = new SyncHRISEmployeesUseCase(employeeRepo, auditLogRepo);
    await useCase.execute(reportPayload);

    expect(employeeRepo.upsertFromHRIS).toHaveBeenCalledWith(
      expect.objectContaining({ managerId: 'mgr-id' }),
    );
  });
});
