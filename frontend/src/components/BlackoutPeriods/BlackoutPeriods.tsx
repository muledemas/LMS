import { useEffect, useState } from 'react';
import type { BlackoutPeriod, LeaveType } from '../../types/policy';

const ALL_LEAVE_TYPES: LeaveType[] = ['Annual', 'Sick', 'Maternity', 'Paternity', 'Unpaid'];

interface Props {
  fetchPeriods: () => Promise<BlackoutPeriod[]>;
  createPeriod: (data: Omit<BlackoutPeriod, 'id'>) => Promise<{ id: string }>;
}

export function BlackoutPeriods({ fetchPeriods, createPeriod }: Props) {
  const [periods, setPeriods]       = useState<BlackoutPeriod[]>([]);
  const [error, setError]           = useState<string | null>(null);
  const [saving, setSaving]         = useState(false);
  const [leaveType, setLeaveType]   = useState<LeaveType | ''>('');
  const [startDate, setStartDate]   = useState('');
  const [endDate, setEndDate]       = useState('');
  const [reason, setReason]         = useState('');

  useEffect(() => {
    fetchPeriods()
      .then(setPeriods)
      .catch(() => setError('Failed to load blackout periods'));
  }, [fetchPeriods]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!startDate || !endDate || !reason) return;
    setSaving(true);
    try {
      const created = await createPeriod({
        leaveType: leaveType || null,
        startDate,
        endDate,
        reason,
      });
      setPeriods(prev => [...prev, {
        id: created.id,
        leaveType: leaveType || null,
        startDate,
        endDate,
        reason,
      }]);
      setLeaveType('');
      setStartDate('');
      setEndDate('');
      setReason('');
    } catch {
      setError('Failed to create blackout period');
    } finally {
      setSaving(false);
    }
  }

  if (error) return <p role="alert">{error}</p>;

  return (
    <section aria-label="Blackout periods">
      <h2>Blackout Periods</h2>
      {periods.length === 0 ? (
        <p>No blackout periods defined</p>
      ) : (
        <ul>
          {periods.map(p => (
            <li key={p.id}>
              {p.leaveType ?? 'All types'}: {p.startDate} – {p.endDate} ({p.reason})
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={handleSubmit} aria-label="Add blackout period">
        <label>
          Leave Type (optional)
          <select value={leaveType} onChange={e => setLeaveType(e.target.value as LeaveType | '')}>
            <option value="">All leave types</option>
            {ALL_LEAVE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label>
          Start Date
          <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} required />
        </label>
        <label>
          End Date
          <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} required />
        </label>
        <label>
          Reason
          <input type="text" value={reason} onChange={e => setReason(e.target.value)} required />
        </label>
        <button type="submit" disabled={saving}>Add Blackout Period</button>
      </form>
    </section>
  );
}
