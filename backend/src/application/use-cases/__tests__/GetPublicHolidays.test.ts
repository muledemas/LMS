import { GetPublicHolidaysUseCase } from '../GetPublicHolidays';
import { PublicHoliday } from '@domain/entities/PublicHoliday';
import type { PublicHolidayRepository } from '@application/ports/PublicHolidayRepository';

const holiday = new PublicHoliday({
  id: 'h-1', date: new Date('2025-01-07'), name: 'Ethiopian Christmas',
  locale: 'et-ET', country: 'Ethiopia',
});

describe('GetPublicHolidaysUseCase — FR-17', () => {
  it('returns holidays for the specified year and locale', async () => {
    const repo: jest.Mocked<PublicHolidayRepository> = {
      findByYearAndLocale: jest.fn().mockResolvedValue([holiday]),
      save: jest.fn(),
    };

    const useCase = new GetPublicHolidaysUseCase(repo);
    const result  = await useCase.execute({ year: 2025, locale: 'et-ET' });

    expect(repo.findByYearAndLocale).toHaveBeenCalledWith(2025, 'et-ET');
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Ethiopian Christmas');
  });

  it('returns empty array when no holidays configured for locale', async () => {
    const repo: jest.Mocked<PublicHolidayRepository> = {
      findByYearAndLocale: jest.fn().mockResolvedValue([]),
      save: jest.fn(),
    };

    const useCase = new GetPublicHolidaysUseCase(repo);
    const result  = await useCase.execute({ year: 2025, locale: 'de-DE' });

    expect(result).toEqual([]);
  });
});
