import { useEffect, useState } from 'react';
import type { LeaveTransaction } from '../../types/balance';

interface Props {
  fetchTransactions: () => Promise<LeaveTransaction[]>;
}

export function LeaveHistory({ fetchTransactions }: Props) {
  const [transactions, setTransactions] = useState<LeaveTransaction[]>([]);
  const [error, setError]               = useState<string | null>(null);

  useEffect(() => {
    fetchTransactions()
      .then(setTransactions)
      .catch(() => setError('Failed to load history'));
  }, [fetchTransactions]);

  if (error) return <p role="alert">{error}</p>;

  return (
    <section aria-label="Leave history">
      <h2>Leave History</h2>
      {transactions.length === 0 ? (
        <p>No transactions found</p>
      ) : (
        <ul>
          {transactions.map(t => (
            <li key={t.id}>
              <span aria-label={t.kind}>{t.kind === 'credit' ? '+' : '−'}</span>
              {t.days} {t.leaveType} — {t.reason}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
