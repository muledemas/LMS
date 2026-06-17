import { useEffect, useState } from 'react';
import type { LeaveTypeConfig } from '../../types/policy';

interface Props {
  fetchConfigs: () => Promise<LeaveTypeConfig[]>;
  saveConfig: (data: Omit<LeaveTypeConfig, 'id'>) => Promise<{ id: string }>;
}

export function PolicyConfig({ fetchConfigs, saveConfig }: Props) {
  const [configs, setConfigs] = useState<LeaveTypeConfig[]>([]);
  const [error, setError]     = useState<string | null>(null);
  const [saving, setSaving]   = useState(false);

  useEffect(() => {
    fetchConfigs()
      .then(setConfigs)
      .catch(() => setError('Failed to load policy configurations'));
  }, [fetchConfigs]);

  async function handleToggleActive(config: LeaveTypeConfig) {
    setSaving(true);
    try {
      await saveConfig({ ...config, active: !config.active });
      setConfigs(prev => prev.map(c => c.id === config.id ? { ...c, active: !c.active } : c));
    } catch {
      setError('Failed to update configuration');
    } finally {
      setSaving(false);
    }
  }

  if (error) return <p role="alert">{error}</p>;

  return (
    <section aria-label="Policy configuration">
      <h2>Leave Type Configuration</h2>
      {configs.length === 0 ? (
        <p>No configurations found</p>
      ) : (
        <ul>
          {configs.map(c => (
            <li key={c.leaveType}>
              <strong>{c.leaveType}</strong>
              {' '}— Entitlement: {c.defaultEntitlementDays} days
              {c.maxBalance != null && `, max balance: ${c.maxBalance}`}
              {' '}
              <button
                onClick={() => handleToggleActive(c)}
                disabled={saving}
                aria-label={`${c.active ? 'Deactivate' : 'Activate'} ${c.leaveType}`}
              >
                {c.active ? 'Deactivate' : 'Activate'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
