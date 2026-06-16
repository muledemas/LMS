import { PublicHoliday } from '@domain/entities/PublicHoliday';

export interface PublicHolidayRepository {
  findByYearAndLocale(year: number, locale: string): Promise<PublicHoliday[]>;
  save(holiday: PublicHoliday): Promise<void>;
}
