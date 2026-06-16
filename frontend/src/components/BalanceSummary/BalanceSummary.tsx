import { useEffect, useState } from 'react';
import type { LeaveBalance } from '../../types/balance';

interface Props {
  fetchBalances: () => Promise<LeaveBalance[]>;
}

export function BalanceSummary({ fetchBalances }: Props) {
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [error, setError]       = useState<string | null>(null);

  useEffect(() => {
    fetchBalances()
      .then(setBalances)
      .catch(() => setError('Failed to load balances'));
  }, [fetchBalances]);

  if (error) return <p role="alert">{error}</p>;

  return (
    <section aria-label="Leave balances">
      <h2>Leave Balances</h2>
      {balances.length === 0 ? (
        <p>No balances found</p>
      ) : (
        <ul>
          {balances.map(b => (
            <li key={b.leaveType}>
              <strong>{b.leaveType}</strong>: {b.available} day(s) available · {b.used} used
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
