import { useEffect, useState } from 'react';
import type { AuditLogEntry } from '../../types/report';

interface Props {
  fetchAuditLog: (filters?: { from?: string; to?: string }) => Promise<AuditLogEntry[]>;
}

export function AuditLog({ fetchAuditLog }: Props) {
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [error, setError]     = useState<string | null>(null);
  const [from, setFrom]       = useState('');
  const [to, setTo]           = useState('');

  async function load() {
    setError(null);
    try {
      const data = await fetchAuditLog({ from: from || undefined, to: to || undefined });
      setEntries(data);
    } catch {
      setError('Failed to load audit log');
    }
  }

  useEffect(() => { void load(); }, []);

  if (error) return <p role="alert">{error}</p>;

  return (
    <section aria-label="Audit log">
      <h2>Audit Log</h2>
      <div>
        <label>
          From <input type="date" value={from} onChange={e => setFrom(e.target.value)} />
        </label>
        <label>
          To <input type="date" value={to} onChange={e => setTo(e.target.value)} />
        </label>
        <button onClick={load}>Filter</button>
      </div>
      {entries.length === 0 ? (
        <p>No audit entries found</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Actor</th>
              <th>Action</th>
              <th>Entity</th>
            </tr>
          </thead>
          <tbody>
            {entries.map(e => (
              <tr key={e.id}>
                <td>{new Date(e.createdAt).toLocaleString()}</td>
                <td>{e.actorId}</td>
                <td>{e.action}</td>
                <td>{e.entityType}: {e.entityId}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
