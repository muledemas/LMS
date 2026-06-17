import { GetLeaveTypeConfigsUseCase } from '../GetLeaveTypeConfigs';
import { UpsertLeaveTypeConfigUseCase } from '../UpsertLeaveTypeConfig';
import { LeaveTypeConfig } from '@domain/entities/LeaveTypeConfig';
import { LeaveType } from '@domain/value-objects/LeaveType';
import type { LeaveTypeConfigRepository } from '@application/ports/LeaveTypeConfigRepository';

const annualConfig = new LeaveTypeConfig({
  id: 'cfg-1', leaveType: LeaveType.Annual,
  defaultEntitlementDays: 20, maxBalance: 30, active: true,
});

describe('GetLeaveTypeConfigsUseCase — FR-18', () => {
  it('returns all leave type configurations', async () => {
    const repo: jest.Mocked<LeaveTypeConfigRepository> = {
      findAll: jest.fn().mockResolvedValue([annualConfig]),
      findByLeaveType: jest.fn(),
      save: jest.fn(),
    };
    const result = await new GetLeaveTypeConfigsUseCase(repo).execute();
    expect(result).toHaveLength(1);
    expect(result[0].leaveType).toBe(LeaveType.Annual);
    expect(result[0].defaultEntitlementDays).toBe(20);
  });

  it('returns empty array when no configs exist', async () => {
    const repo: jest.Mocked<LeaveTypeConfigRepository> = {
      findAll: jest.fn().mockResolvedValue([]),
      findByLeaveType: jest.fn(),
      save: jest.fn(),
    };
    const result = await new GetLeaveTypeConfigsUseCase(repo).execute();
    expect(result).toEqual([]);
  });
});

describe('UpsertLeaveTypeConfigUseCase — FR-18', () => {
  it('creates a new config when none exists for the leave type', async () => {
    const repo: jest.Mocked<LeaveTypeConfigRepository> = {
      findAll: jest.fn(),
      findByLeaveType: jest.fn().mockResolvedValue(null),
      save: jest.fn(),
    };
    const useCase = new UpsertLeaveTypeConfigUseCase(repo);
    const result  = await useCase.execute({
      leaveType: LeaveType.Sick, defaultEntitlementDays: 10, maxBalance: null, active: true,
    });
    expect(result.leaveType).toBe(LeaveType.Sick);
    expect(result.defaultEntitlementDays).toBe(10);
    expect(repo.save).toHaveBeenCalledWith(result);
  });

  it('updates existing config when one already exists (archive/edit)', async () => {
    const repo: jest.Mocked<LeaveTypeConfigRepository> = {
      findAll: jest.fn(),
      findByLeaveType: jest.fn().mockResolvedValue(annualConfig),
      save: jest.fn(),
    };
    const useCase = new UpsertLeaveTypeConfigUseCase(repo);
    const result  = await useCase.execute({
      leaveType: LeaveType.Annual, defaultEntitlementDays: 25, maxBalance: 35, active: false,
    });
    expect(result.id).toBe(annualConfig.id);
    expect(result.defaultEntitlementDays).toBe(25);
    expect(result.active).toBe(false);
  });
});
