import { render, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import { PublicHolidayList } from './PublicHolidayList';
import type { PublicHoliday } from '../../types/calendar';

const holidays: PublicHoliday[] = [
  { id: 'h1', date: '2025-01-07', name: 'Ethiopian Christmas', locale: 'et-ET', country: 'Ethiopia' },
  { id: 'h2', date: '2025-09-11', name: 'Ethiopian New Year',  locale: 'et-ET', country: 'Ethiopia' },
];

describe('PublicHolidayList', () => {
  it('renders one row per holiday (FR-17)', async () => {
    render(<PublicHolidayList year={2025} locale="et-ET" fetchHolidays={vi.fn().mockResolvedValue(holidays)} />);
    await waitFor(() => expect(screen.getByText(/Ethiopian Christmas/)).toBeInTheDocument());
    expect(screen.getByText(/Ethiopian New Year/)).toBeInTheDocument();
  });

  it('shows empty state when no holidays for locale', async () => {
    render(<PublicHolidayList year={2025} locale="de-DE" fetchHolidays={vi.fn().mockResolvedValue([])} />);
    await waitFor(() => expect(screen.getByText(/No public holidays configured/)).toBeInTheDocument());
  });

  it('shows error when fetch fails', async () => {
    render(<PublicHolidayList year={2025} locale="et-ET" fetchHolidays={vi.fn().mockRejectedValue(new Error())} />);
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
  });
});
