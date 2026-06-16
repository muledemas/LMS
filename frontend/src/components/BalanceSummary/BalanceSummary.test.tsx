import { render, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import { BalanceSummary } from './BalanceSummary';
import type { LeaveBalance } from '../../types/balance';

const balances: LeaveBalance[] = [
  { leaveType: 'Annual', available: 10, used: 2 },
  { leaveType: 'Sick',   available: 5,  used: 0 },
];

describe('BalanceSummary', () => {
  it('renders a balance row for each leave type (FR-09)', async () => {
    render(<BalanceSummary fetchBalances={vi.fn().mockResolvedValue(balances)} />);
    await waitFor(() => expect(screen.getByText(/Annual/)).toBeInTheDocument());
    expect(screen.getByText(/Sick/)).toBeInTheDocument();
    expect(screen.getByText(/10 day\(s\) available/)).toBeInTheDocument();
  });

  it('shows empty state when no balances returned', async () => {
    render(<BalanceSummary fetchBalances={vi.fn().mockResolvedValue([])} />);
    await waitFor(() => expect(screen.getByText(/No balances found/)).toBeInTheDocument());
  });

  it('shows error message when fetch fails', async () => {
    render(<BalanceSummary fetchBalances={vi.fn().mockRejectedValue(new Error('network'))} />);
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
  });
});
