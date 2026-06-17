import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { vi } from 'vitest';
import { BlackoutPeriods } from './BlackoutPeriods';
import type { BlackoutPeriod } from '../../types/policy';

const periods: BlackoutPeriod[] = [
  { id: 'bp-1', leaveType: null, startDate: '2025-12-24', endDate: '2025-12-31', reason: 'Year-end freeze' },
];

describe('BlackoutPeriods', () => {
  it('renders existing blackout periods (FR-20)', async () => {
    render(<BlackoutPeriods fetchPeriods={vi.fn().mockResolvedValue(periods)} createPeriod={vi.fn()} />);
    await waitFor(() => expect(screen.getByText(/Year-end freeze/)).toBeInTheDocument());
    expect(screen.getByText(/All types/)).toBeInTheDocument();
  });

  it('shows empty state when no periods exist', async () => {
    render(<BlackoutPeriods fetchPeriods={vi.fn().mockResolvedValue([])} createPeriod={vi.fn()} />);
    await waitFor(() => expect(screen.getByText(/No blackout periods defined/)).toBeInTheDocument());
  });

  it('calls createPeriod and appends new period on form submit', async () => {
    const createPeriod = vi.fn().mockResolvedValue({ id: 'bp-new' });
    render(<BlackoutPeriods fetchPeriods={vi.fn().mockResolvedValue([])} createPeriod={createPeriod} />);
    await waitFor(() => screen.getByRole('form', { name: /Add blackout period/ }));

    fireEvent.change(screen.getByLabelText(/Start Date/), { target: { value: '2025-12-20' } });
    fireEvent.change(screen.getByLabelText(/End Date/),   { target: { value: '2025-12-25' } });
    fireEvent.change(screen.getByLabelText(/Reason/),     { target: { value: 'Holiday' } });
    fireEvent.click(screen.getByRole('button', { name: /Add Blackout Period/ }));

    await waitFor(() =>
      expect(createPeriod).toHaveBeenCalledWith(
        expect.objectContaining({ reason: 'Holiday', startDate: '2025-12-20' }),
      ),
    );
    await waitFor(() => expect(screen.getByText(/Holiday/)).toBeInTheDocument());
  });

  it('shows error alert when fetch fails', async () => {
    render(<BlackoutPeriods fetchPeriods={vi.fn().mockRejectedValue(new Error('net'))} createPeriod={vi.fn()} />);
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
  });
});
