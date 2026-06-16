import { db } from '@infrastructure/database/client';
import { PublicHoliday } from '@domain/entities/PublicHoliday';
import { PublicHolidayRepository } from '@application/ports/PublicHolidayRepository';

function rowToHoliday(row: Record<string, unknown>): PublicHoliday {
  return new PublicHoliday({
    id:      row.id as string,
    date:    new Date(row.date as string),
    name:    row.name as string,
    locale:  row.locale as string,
    country: row.country as string,
  });
}

export class PostgresPublicHolidayRepository implements PublicHolidayRepository {
  async findByYearAndLocale(year: number, locale: string): Promise<PublicHoliday[]> {
    const { rows } = await db.query(
      `SELECT * FROM public_holidays
       WHERE EXTRACT(YEAR FROM date) = $1 AND locale = $2
       ORDER BY date ASC`,
      [year, locale],
    );
    return rows.map(rowToHoliday);
  }

  async save(holiday: PublicHoliday): Promise<void> {
    await db.query(
      `INSERT INTO public_holidays (id, date, name, locale, country)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (date, locale) DO UPDATE SET
         name    = EXCLUDED.name,
         country = EXCLUDED.country`,
      [holiday.id, holiday.date, holiday.name, holiday.locale, holiday.country],
    );
  }
}
