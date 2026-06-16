import { v4 as uuid } from 'uuid';
import { PublicHoliday } from '@domain/entities/PublicHoliday';
import { PublicHolidayRepository } from '@application/ports/PublicHolidayRepository';

export interface CreatePublicHolidayInput {
  date: Date;
  name: string;
  locale: string;
  country: string;
}

export class CreatePublicHolidayUseCase {
  constructor(private readonly publicHolidayRepo: PublicHolidayRepository) {}

  async execute(input: CreatePublicHolidayInput): Promise<PublicHoliday> {
    const holiday = new PublicHoliday({
      id:      uuid(),
      date:    input.date,
      name:    input.name,
      locale:  input.locale,
      country: input.country,
    });
    await this.publicHolidayRepo.save(holiday);
    return holiday;
  }
}
