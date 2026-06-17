import { CreateBlackoutPeriodUseCase } from '../CreateBlackoutPeriod';
import { GetBlackoutPeriodsUseCase } from '../GetBlackoutPeriods';
import { BlackoutPeriod } from '@domain/entities/BlackoutPeriod';
import { LeaveType } from '@domain/value-objects/LeaveType';
import type { BlackoutPeriodRepository } from '@application/ports/BlackoutPeriodRepository';

const period = new BlackoutPeriod({
  id: 'bp-1', leaveType: LeaveType.Annual,
  startDate: new Date('2025-12-20'), endDate: new Date('2026-01-05'), reason: 'Year-end freeze',
});

function makeRepo(overrides: Partial<jest.Mocked<BlackoutPeriodRepository>> = {}): jest.Mocked<BlackoutPeriodRepository> {
  return {
    findOverlapping: jest.fn().mockResolvedValue([]),
    findAll: jest.fn().mockResolvedValue([period]),
    save: jest.fn(),
    ...overrides,
  };
}

describe('CreateBlackoutPeriodUseCase — FR-21', () => {
  it('creates and persists a blackout period', async () => {
    const repo = makeRepo();
    const result = await new CreateBlackoutPeriodUseCase(repo).execute({
      leaveType: LeaveType.Annual,
      startDate: new Date('2025-12-20'),
      endDate:   new Date('2026-01-05'),
      reason:    'Year-end freeze',
    });
    expect(result.leaveType).toBe(LeaveType.Annual);
    expect(result.reason).toBe('Year-end freeze');
    expect(repo.save).toHaveBeenCalledWith(result);
  });

  it('creates a blackout period that applies to all leave types when leaveType is null', async () => {
    const repo = makeRepo();
    const result = await new CreateBlackoutPeriodUseCase(repo).execute({
      leaveType: null,
      startDate: new Date('2025-12-25'),
      endDate:   new Date('2025-12-26'),
      reason:    'Public holiday block',
    });
    expect(result.leaveType).toBeNull();
  });
});

describe('GetBlackoutPeriodsUseCase — FR-21', () => {
  it('returns all blackout periods', async () => {
    const repo = makeRepo();
    const result = await new GetBlackoutPeriodsUseCase(repo).execute();
    expect(result).toHaveLength(1);
    expect(result[0].reason).toBe('Year-end freeze');
  });
});
