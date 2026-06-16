import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import { LeaveRequestForm } from './LeaveRequestForm';
import * as api from '../../api/leaveRequests';

vi.mock('../../api/leaveRequests');

describe('LeaveRequestForm', () => {
  it('renders all form fields', () => {
    render(<LeaveRequestForm onSuccess={vi.fn()} />);
    expect(screen.getByLabelText(/leave type/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/start date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/end date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/note/i)).toBeInTheDocument();
  });

  it('calls onSuccess after successful submission', async () => {
    vi.mocked(api.submitLeaveRequest).mockResolvedValue({} as never);
    const onSuccess = vi.fn();
    render(<LeaveRequestForm onSuccess={onSuccess} />);

    fireEvent.change(screen.getByLabelText(/start date/i), { target: { value: '2027-01-06' } });
    fireEvent.change(screen.getByLabelText(/end date/i),   { target: { value: '2027-01-10' } });
    fireEvent.click(screen.getByRole('button', { name: /submit/i }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
  });

  // MAT-10: displays balance error from API
  it('shows error message when API rejects with insufficient balance (MAT-10)', async () => {
    vi.mocked(api.submitLeaveRequest).mockRejectedValue(
      new Error('Insufficient balance: 2 day(s) available, 5 requested'),
    );
    render(<LeaveRequestForm onSuccess={vi.fn()} />);

    fireEvent.change(screen.getByLabelText(/start date/i), { target: { value: '2027-01-06' } });
    fireEvent.change(screen.getByLabelText(/end date/i),   { target: { value: '2027-01-10' } });
    fireEvent.click(screen.getByRole('button', { name: /submit/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('2 day(s) available');
    });
  });
});
