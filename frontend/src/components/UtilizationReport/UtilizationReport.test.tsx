import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { vi } from 'vitest';
import { UtilizationReport } from './UtilizationReport';
import type { UtilizationReport as ReportData } from '../../types/report';

const report: ReportData = {
  rows: [
    { employeeId: 'e1', employeeName: 'Alice', department: 'Eng', leaveType: 'Annual', totalDays: 5 },
    { employeeId: 'e2', employeeName: 'Bob',   department: 'HR',  leaveType: 'Sick',   totalDays: 2 },
  ],
  pendingApprovals: { total: 3, oldestPendingAt: null },
};

describe('UtilizationReport', () => {
  it('renders employee rows and pending count (FR-22 / MAT-12)', async () => {
    render(<UtilizationReport fetchReport={vi.fn().mockResolvedValue(report)} exportReport={vi.fn()} />);
    await waitFor(() => expect(screen.getByText('Alice')).toBeInTheDocument());
    expect(screen.getByText('Bob')).toBeInTheDocument();
    expect(screen.getByText(/Pending approvals:/).textContent).toContain('3');
  });

  it('shows empty state when no rows returned', async () => {
    const empty: ReportData = { rows: [], pendingApprovals: { total: 0, oldestPendingAt: null } };
    render(<UtilizationReport fetchReport={vi.fn().mockResolvedValue(empty)} exportReport={vi.fn()} />);
    await waitFor(() => expect(screen.getByText(/No leave recorded/)).toBeInTheDocument());
  });

  it('calls exportReport with csv when Export CSV clicked', async () => {
    const exportFn = vi.fn().mockResolvedValue(new Blob(['csv'], { type: 'text/csv' }));
    global.URL.createObjectURL = vi.fn().mockReturnValue('blob:url');
    global.URL.revokeObjectURL = vi.fn();
    render(<UtilizationReport fetchReport={vi.fn().mockResolvedValue(report)} exportReport={exportFn} />);
    await waitFor(() => screen.getByText('Alice'));
    fireEvent.click(screen.getByRole('button', { name: /Export CSV/ }));
    await waitFor(() => expect(exportFn).toHaveBeenCalledWith('csv', expect.any(String), expect.any(String)));
  });

  it('shows error alert when fetch fails', async () => {
    render(<UtilizationReport fetchReport={vi.fn().mockRejectedValue(new Error('net'))} exportReport={vi.fn()} />);
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
  });
});
