import { useEffect, useState } from 'react';
import type { UtilizationReport as UtilizationReportData } from '../../types/report';

interface Props {
  fetchReport: (from: string, to: string) => Promise<UtilizationReportData>;
  exportReport: (format: 'csv' | 'pdf', from: string, to: string) => Promise<Blob>;
}

export function UtilizationReport({ fetchReport, exportReport }: Props) {
  const currentYear = new Date().getFullYear();
  const [from, setFrom]       = useState(`${currentYear}-01-01`);
  const [to, setTo]           = useState(`${currentYear}-12-31`);
  const [report, setReport]   = useState<UtilizationReportData | null>(null);
  const [error, setError]     = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchReport(from, to);
      setReport(data);
    } catch {
      setError('Failed to load report');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function handleExport(format: 'csv' | 'pdf') {
    try {
      const blob = await exportReport(format, from, to);
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = `utilization-${from}-${to}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError('Failed to export report');
    }
  }

  if (error) return <p role="alert">{error}</p>;

  return (
    <section aria-label="Leave utilization report">
      <h2>Leave Utilization Report</h2>
      <div>
        <label>
          From <input type="date" value={from} onChange={e => setFrom(e.target.value)} />
        </label>
        <label>
          To <input type="date" value={to} onChange={e => setTo(e.target.value)} />
        </label>
        <button onClick={load} disabled={loading}>Load Report</button>
        <button onClick={() => handleExport('csv')} disabled={!report}>Export CSV</button>
        <button onClick={() => handleExport('pdf')} disabled={!report}>Export PDF</button>
      </div>
      {report && (
        <>
          <p>Pending approvals: <strong>{report.pendingApprovals.total}</strong></p>
          {report.rows.length === 0 ? (
            <p>No leave recorded in this period</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Leave Type</th>
                  <th>Days</th>
                </tr>
              </thead>
              <tbody>
                {report.rows.map((r, i) => (
                  <tr key={i}>
                    <td>{r.employeeName}</td>
                    <td>{r.department ?? '—'}</td>
                    <td>{r.leaveType}</td>
                    <td>{r.totalDays}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </section>
  );
}
