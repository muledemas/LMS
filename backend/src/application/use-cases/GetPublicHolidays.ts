import { PublicHoliday } from '@domain/entities/PublicHoliday';
import { PublicHolidayRepository } from '@application/ports/PublicHolidayRepository';

export interface GetPublicHolidaysInput {
  year: number;
  locale: string;
}

export class GetPublicHolidaysUseCase {
  constructor(private readonly publicHolidayRepo: PublicHolidayRepository) {}

  async execute(input: GetPublicHolidaysInput): Promise<PublicHoliday[]> {
    return this.publicHolidayRepo.findByYearAndLocale(input.year, input.locale);
  }
}
