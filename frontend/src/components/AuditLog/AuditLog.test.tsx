import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { vi } from 'vitest';
import { AuditLog } from './AuditLog';
import type { AuditLogEntry } from '../../types/report';

const entries: AuditLogEntry[] = [
  {
    id: 'al-1', actorId: 'emp-1', action: 'leave_submitted',
    entityType: 'LeaveRequest', entityId: 'req-1',
    metadata: {}, createdAt: '2025-06-01T10:00:00Z',
  },
  {
    id: 'al-2', actorId: 'mgr-1', action: 'leave_approved',
    entityType: 'LeaveRequest', entityId: 'req-1',
    metadata: {}, createdAt: '2025-06-02T09:00:00Z',
  },
];

describe('AuditLog', () => {
  it('renders one row per audit entry (FR-25)', async () => {
    render(<AuditLog fetchAuditLog={vi.fn().mockResolvedValue(entries)} />);
    await waitFor(() => expect(screen.getByText('leave_submitted')).toBeInTheDocument());
    expect(screen.getByText('leave_approved')).toBeInTheDocument();
  });

  it('shows empty state when no entries', async () => {
    render(<AuditLog fetchAuditLog={vi.fn().mockResolvedValue([])} />);
    await waitFor(() => expect(screen.getByText(/No audit entries found/)).toBeInTheDocument());
  });

  it('re-fetches with filters when Filter button is clicked', async () => {
    const fetchFn = vi.fn().mockResolvedValue(entries);
    render(<AuditLog fetchAuditLog={fetchFn} />);
    await waitFor(() => screen.getByText('leave_submitted'));

    fireEvent.change(screen.getByLabelText(/From/), { target: { value: '2025-06-01' } });
    fireEvent.change(screen.getByLabelText(/To/),   { target: { value: '2025-06-30' } });
    fireEvent.click(screen.getByRole('button', { name: /Filter/ }));

    await waitFor(() =>
      expect(fetchFn).toHaveBeenLastCalledWith({ from: '2025-06-01', to: '2025-06-30' }),
    );
  });

  it('shows error alert when fetch fails', async () => {
    render(<AuditLog fetchAuditLog={vi.fn().mockRejectedValue(new Error('net'))} />);
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
  });
});
