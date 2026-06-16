import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import { ManagerApprovalView } from './ManagerApprovalView';
import * as api from '../../api/leaveRequests';
import type { LeaveRequest } from '../../types/leaveRequest';

vi.mock('../../api/leaveRequests');

const pending: LeaveRequest = {
  id: 'r1', employeeId: 'emp-1', managerId: 'mgr-1', skipLevelId: 'skip-1',
  type: 'Annual', startDate: '2027-01-06', endDate: '2027-01-10',
  workingDays: 5, status: 'Pending', createdAt: '', updatedAt: '',
};

describe('ManagerApprovalView', () => {
  it('renders pending requests with Approve and Reject buttons (FR-04)', async () => {
    const fetchPending = vi.fn().mockResolvedValue([pending]);
    render(<ManagerApprovalView fetchPending={fetchPending} />);
    await waitFor(() => expect(screen.getByRole('button', { name: /approve/i })).toBeInTheDocument());
    expect(screen.getByRole('button', { name: /reject/i })).toBeInTheDocument();
  });

  it('calls approveLeaveRequest when Approve clicked (MAT-9)', async () => {
    const fetchPending = vi.fn().mockResolvedValue([pending]);
    vi.mocked(api.approveLeaveRequest).mockResolvedValue();
    render(<ManagerApprovalView fetchPending={fetchPending} />);
    await waitFor(() => fireEvent.click(screen.getByRole('button', { name: /approve/i })));
    expect(api.approveLeaveRequest).toHaveBeenCalledWith('r1');
  });

  it('shows empty state when no pending requests', async () => {
    const fetchPending = vi.fn().mockResolvedValue([]);
    render(<ManagerApprovalView fetchPending={fetchPending} />);
    await waitFor(() => expect(screen.getByText(/no pending/i)).toBeInTheDocument());
  });
});
