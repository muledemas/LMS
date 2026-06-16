import { useEffect, useState } from 'react';
import type { PublicHoliday } from '../../types/calendar';

interface Props {
  year: number;
  locale: string;
  fetchHolidays: (year: number, locale: string) => Promise<PublicHoliday[]>;
}

export function PublicHolidayList({ year, locale, fetchHolidays }: Props) {
  const [holidays, setHolidays] = useState<PublicHoliday[]>([]);
  const [error, setError]       = useState<string | null>(null);

  useEffect(() => {
    fetchHolidays(year, locale)
      .then(setHolidays)
      .catch(() => setError('Failed to load public holidays'));
  }, [year, locale, fetchHolidays]);

  if (error) return <p role="alert">{error}</p>;

  return (
    <section aria-label="Public holidays">
      <h2>Public Holidays {year}</h2>
      {holidays.length === 0 ? (
        <p>No public holidays configured for this locale</p>
      ) : (
        <ul>
          {holidays.map(h => (
            <li key={h.id}>
              {new Date(h.date).toLocaleDateString()} — <strong>{h.name}</strong>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
