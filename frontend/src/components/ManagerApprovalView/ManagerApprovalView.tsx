import { useState, useEffect } from 'react';
import { LeaveRequest } from '../../types/leaveRequest';
import { approveLeaveRequest, rejectLeaveRequest } from '../../api/leaveRequests';

interface Props {
  fetchPending: () => Promise<LeaveRequest[]>;
}

export function ManagerApprovalView({ fetchPending }: Props) {
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [error,    setError]    = useState<string | null>(null);

  async function load() {
    try {
      setRequests(await fetchPending());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    }
  }

  useEffect(() => { void load(); }, []);

  async function handleApprove(id: string) {
    try {
      await approveLeaveRequest(id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Approve failed');
    }
  }

  async function handleReject(id: string) {
    const comment = window.prompt('Rejection reason (optional):') ?? undefined;
    try {
      await rejectLeaveRequest(id, comment);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reject failed');
    }
  }

  if (error) return <p role="alert">{error}</p>;

  return (
    <ul aria-label="Pending approvals">
      {requests.map(r => (
        <li key={r.id}>
          <span>{r.employeeId} — {r.type} — {r.startDate} to {r.endDate} ({r.workingDays} days)</span>
          <button onClick={() => handleApprove(r.id)}>Approve</button>
          <button onClick={() => handleReject(r.id)}>Reject</button>
        </li>
      ))}
      {requests.length === 0 && <li>No pending approvals.</li>}
    </ul>
  );
}
