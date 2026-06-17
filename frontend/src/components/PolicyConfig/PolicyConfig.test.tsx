import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { vi } from 'vitest';
import { PolicyConfig } from './PolicyConfig';
import type { LeaveTypeConfig } from '../../types/policy';

const configs: LeaveTypeConfig[] = [
  { id: 'cfg-1', leaveType: 'Annual', defaultEntitlementDays: 20, maxBalance: 30, active: true },
  { id: 'cfg-2', leaveType: 'Sick',   defaultEntitlementDays: 10, maxBalance: null, active: false },
];

describe('PolicyConfig', () => {
  it('renders a row for each leave type config (FR-18)', async () => {
    render(<PolicyConfig fetchConfigs={vi.fn().mockResolvedValue(configs)} saveConfig={vi.fn()} />);
    await waitFor(() => expect(screen.getByText(/Annual/)).toBeInTheDocument());
    expect(screen.getByText(/Sick/)).toBeInTheDocument();
    expect(screen.getByText(/20 days/)).toBeInTheDocument();
  });

  it('shows empty state when no configs returned', async () => {
    render(<PolicyConfig fetchConfigs={vi.fn().mockResolvedValue([])} saveConfig={vi.fn()} />);
    await waitFor(() => expect(screen.getByText(/No configurations found/)).toBeInTheDocument());
  });

  it('calls saveConfig with toggled active value when button is clicked', async () => {
    const saveConfig = vi.fn().mockResolvedValue({ id: 'cfg-1' });
    render(<PolicyConfig fetchConfigs={vi.fn().mockResolvedValue(configs)} saveConfig={saveConfig} />);
    await waitFor(() => screen.getByLabelText(/Deactivate Annual/));
    fireEvent.click(screen.getByLabelText(/Deactivate Annual/));
    await waitFor(() =>
      expect(saveConfig).toHaveBeenCalledWith(
        expect.objectContaining({ leaveType: 'Annual', active: false }),
      ),
    );
  });

  it('shows error alert when fetch fails', async () => {
    render(<PolicyConfig fetchConfigs={vi.fn().mockRejectedValue(new Error('net'))} saveConfig={vi.fn()} />);
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
  });
});
