import { useState, FormEvent } from 'react';
import { LeaveType, SubmitLeaveRequestPayload } from '../../types/leaveRequest';
import { submitLeaveRequest } from '../../api/leaveRequests';

const LEAVE_TYPES: LeaveType[] = ['Annual', 'Sick', 'Maternity', 'Paternity', 'Unpaid'];

interface Props {
  onSuccess: () => void;
}

export function LeaveRequestForm({ onSuccess }: Props) {
  const [type,      setType]      = useState<LeaveType>('Annual');
  const [startDate, setStartDate] = useState('');
  const [endDate,   setEndDate]   = useState('');
  const [note,      setNote]      = useState('');
  const [error,     setError]     = useState<string | null>(null);
  const [loading,   setLoading]   = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const payload: SubmitLeaveRequestPayload = { type, startDate, endDate, note: note || undefined };
      await submitLeaveRequest(payload);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} aria-label="Leave request form">
      <div>
        <label htmlFor="type">Leave type</label>
        <select id="type" value={type} onChange={e => setType(e.target.value as LeaveType)} required>
          {LEAVE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      <div>
        <label htmlFor="startDate">Start date</label>
        <input id="startDate" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} required />
      </div>

      <div>
        <label htmlFor="endDate">End date</label>
        <input id="endDate" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} required />
      </div>

      <div>
        <label htmlFor="note">Note (optional)</label>
        <textarea id="note" value={note} onChange={e => setNote(e.target.value)} maxLength={500} />
      </div>

      {error && <p role="alert" style={{ color: 'red' }}>{error}</p>}

      <button type="submit" disabled={loading}>
        {loading ? 'Submitting…' : 'Submit request'}
      </button>
    </form>
  );
}
