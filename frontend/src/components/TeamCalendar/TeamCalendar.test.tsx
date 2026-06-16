import { render, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import { TeamCalendar } from './TeamCalendar';
import type { CalendarEntry } from '../../types/calendar';

const entries: CalendarEntry[] = [
  {
    requestId: 'r1', employeeId: 'emp-1', employeeName: 'Alice',
    leaveType: 'Annual', startDate: '2025-06-02', endDate: '2025-06-06', workingDays: 5,
  },
];

describe('TeamCalendar', () => {
  it('renders an entry for each team member on leave (FR-14)', async () => {
    render(<TeamCalendar from="2025-06-01" to="2025-06-30" fetchEntries={vi.fn().mockResolvedValue(entries)} />);
    await waitFor(() => expect(screen.getByText(/Alice/)).toBeInTheDocument());
    expect(screen.getByText(/Annual/)).toBeInTheDocument();
    expect(screen.getByText(/5 day\(s\)/)).toBeInTheDocument();
  });

  it('shows empty state when no team leave in period', async () => {
    render(<TeamCalendar from="2025-06-01" to="2025-06-30" fetchEntries={vi.fn().mockResolvedValue([])} />);
    await waitFor(() => expect(screen.getByText(/No approved leave/)).toBeInTheDocument());
  });

  it('shows error when fetch fails', async () => {
    render(<TeamCalendar from="2025-06-01" to="2025-06-30" fetchEntries={vi.fn().mockRejectedValue(new Error())} />);
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
  });
});
