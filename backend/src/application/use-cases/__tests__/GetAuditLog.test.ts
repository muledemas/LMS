import { GetAuditLogUseCase } from '../GetAuditLog';
import { AuditLog } from '@domain/entities/AuditLog';
import type { AuditLogRepository } from '@application/ports/AuditLogRepository';

function makeMock() {
  const repo: jest.Mocked<AuditLogRepository> = {
    save: jest.fn(),
    findAll: jest.fn(),
  };
  return repo;
}

const entries: AuditLog[] = [
  new AuditLog({
    id: 'al-1', actorId: 'emp-1', action: 'leave_submitted',
    entityType: 'LeaveRequest', entityId: 'req-1',
    metadata: { leaveType: 'Annual', days: 5 },
    createdAt: new Date('2025-06-01'),
  }),
  new AuditLog({
    id: 'al-2', actorId: 'mgr-1', action: 'leave_approved',
    entityType: 'LeaveRequest', entityId: 'req-1',
    metadata: {},
    createdAt: new Date('2025-06-02'),
  }),
];

describe('GetAuditLogUseCase — FR-25', () => {
  it('returns all audit log entries when no filters supplied', async () => {
    const repo = makeMock();
    repo.findAll.mockResolvedValue(entries);

    const useCase = new GetAuditLogUseCase(repo);
    const result = await useCase.execute({});

    expect(result).toHaveLength(2);
    expect(result[0].action).toBe('leave_submitted');
    expect(repo.findAll).toHaveBeenCalledWith({});
  });

  it('passes filters through to the repository', async () => {
    const repo = makeMock();
    repo.findAll.mockResolvedValue([entries[1]]);

    const useCase = new GetAuditLogUseCase(repo);
    const result = await useCase.execute({ action: 'leave_approved', actorId: 'mgr-1' });

    expect(result).toHaveLength(1);
    expect(repo.findAll).toHaveBeenCalledWith({ action: 'leave_approved', actorId: 'mgr-1' });
  });

  it('returns empty array when no entries match', async () => {
    const repo = makeMock();
    repo.findAll.mockResolvedValue([]);

    const useCase = new GetAuditLogUseCase(repo);
    const result = await useCase.execute({ entityId: 'non-existent' });

    expect(result).toEqual([]);
  });
});
