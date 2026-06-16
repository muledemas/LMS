import { useEffect, useState } from 'react';
import type { CalendarEntry } from '../../types/calendar';

interface Props {
  from: string;
  to: string;
  fetchEntries: (from: string, to: string) => Promise<CalendarEntry[]>;
}

export function TeamCalendar({ from, to, fetchEntries }: Props) {
  const [entries, setEntries] = useState<CalendarEntry[]>([]);
  const [error, setError]     = useState<string | null>(null);

  useEffect(() => {
    fetchEntries(from, to)
      .then(setEntries)
      .catch(() => setError('Failed to load team calendar'));
  }, [from, to, fetchEntries]);

  if (error) return <p role="alert">{error}</p>;

  return (
    <section aria-label="Team calendar">
      <h2>Team Leave Calendar</h2>
      {entries.length === 0 ? (
        <p>No approved leave in this period</p>
      ) : (
        <ul>
          {entries.map(e => (
            <li key={e.requestId}>
              <strong>{e.employeeName}</strong> — {e.leaveType}:{' '}
              {new Date(e.startDate).toLocaleDateString()} to{' '}
              {new Date(e.endDate).toLocaleDateString()}
              {' '}({e.workingDays} day(s))
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
