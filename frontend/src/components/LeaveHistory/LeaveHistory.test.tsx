import { render, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import { LeaveHistory } from './LeaveHistory';
import type { LeaveTransaction } from '../../types/balance';

const transactions: LeaveTransaction[] = [
  { id: 't1', leaveType: 'Annual', kind: 'debit',  days: 5, reason: 'Leave approved',  createdAt: '2025-03-01T00:00:00Z' },
  { id: 't2', leaveType: 'Annual', kind: 'credit', days: 1.5, reason: 'Monthly accrual', createdAt: '2025-02-01T00:05:00Z' },
];

describe('LeaveHistory', () => {
  it('renders a row for each transaction (FR-13)', async () => {
    render(<LeaveHistory fetchTransactions={vi.fn().mockResolvedValue(transactions)} />);
    await waitFor(() => expect(screen.getByText(/Leave approved/)).toBeInTheDocument());
    expect(screen.getByText(/Monthly accrual/)).toBeInTheDocument();
  });

  it('shows empty state when no transactions returned', async () => {
    render(<LeaveHistory fetchTransactions={vi.fn().mockResolvedValue([])} />);
    await waitFor(() => expect(screen.getByText(/No transactions found/)).toBeInTheDocument());
  });

  it('shows error message when fetch fails', async () => {
    render(<LeaveHistory fetchTransactions={vi.fn().mockRejectedValue(new Error('network'))} />);
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
  });
});
