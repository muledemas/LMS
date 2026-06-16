import { useState, useEffect } from 'react';
import { LeaveRequest } from '../../types/leaveRequest';
import { getMyLeaveRequests, cancelLeaveRequest } from '../../api/leaveRequests';

export function LeaveRequestList() {
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [error,    setError]    = useState<string | null>(null);

  async function load() {
    try {
      setRequests(await getMyLeaveRequests());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load requests');
    }
  }

  useEffect(() => { void load(); }, []);

  async function handleCancel(id: string) {
    try {
      await cancelLeaveRequest(id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cancel failed');
    }
  }

  if (error) return <p role="alert">{error}</p>;

  return (
    <ul aria-label="Your leave requests">
      {requests.map(r => (
        <li key={r.id}>
          <span>{r.type} — {r.startDate} to {r.endDate} ({r.workingDays} days) — {r.status}</span>
          {(r.status === 'Pending' || r.status === 'Approved') && (
            <button onClick={() => handleCancel(r.id)}>Cancel</button>
          )}
        </li>
      ))}
      {requests.length === 0 && <li>No leave requests found.</li>}
    </ul>
  );
}
