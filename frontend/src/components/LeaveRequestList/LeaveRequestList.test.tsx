import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import { LeaveRequestList } from './LeaveRequestList';
import * as api from '../../api/leaveRequests';
import type { LeaveRequest } from '../../types/leaveRequest';

vi.mock('../../api/leaveRequests');

const pending: LeaveRequest = {
  id: 'r1', employeeId: 'e1', managerId: 'm1', skipLevelId: 's1',
  type: 'Annual', startDate: '2027-01-06', endDate: '2027-01-10',
  workingDays: 5, status: 'Pending', createdAt: '', updatedAt: '',
};

describe('LeaveRequestList', () => {
  it('renders a list of requests', async () => {
    vi.mocked(api.getMyLeaveRequests).mockResolvedValue([pending]);
    render(<LeaveRequestList />);
    await waitFor(() => expect(screen.getByText(/Annual/)).toBeInTheDocument());
    expect(screen.getByText(/Pending/)).toBeInTheDocument();
  });

  it('shows Cancel button for Pending requests (FR-06)', async () => {
    vi.mocked(api.getMyLeaveRequests).mockResolvedValue([pending]);
    render(<LeaveRequestList />);
    await waitFor(() => expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument());
  });

  it('calls cancelLeaveRequest when Cancel is clicked', async () => {
    vi.mocked(api.getMyLeaveRequests).mockResolvedValue([pending]);
    vi.mocked(api.cancelLeaveRequest).mockResolvedValue();
    render(<LeaveRequestList />);
    await waitFor(() => fireEvent.click(screen.getByRole('button', { name: /cancel/i })));
    expect(api.cancelLeaveRequest).toHaveBeenCalledWith('r1');
  });
});
