import type { LeaveTypeConfig, BlackoutPeriod, LeaveType } from '../types/policy';

const BASE = '/api/policy';

function authHeaders(): HeadersInit {
  const token = localStorage.getItem('token');
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
}

export async function getLeaveTypeConfigs(): Promise<LeaveTypeConfig[]> {
  const res = await fetch(`${BASE}/leave-types`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to fetch leave type configs');
  return res.json() as Promise<LeaveTypeConfig[]>;
}

export async function upsertLeaveTypeConfig(
  data: Omit<LeaveTypeConfig, 'id'>,
): Promise<{ id: string; leaveType: LeaveType }> {
  const res = await fetch(`${BASE}/leave-types`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to save leave type config');
  return res.json() as Promise<{ id: string; leaveType: LeaveType }>;
}

export async function getBlackoutPeriods(): Promise<BlackoutPeriod[]> {
  const res = await fetch(`${BASE}/blackout-periods`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to fetch blackout periods');
  return res.json() as Promise<BlackoutPeriod[]>;
}

export async function createBlackoutPeriod(
  data: Omit<BlackoutPeriod, 'id'>,
): Promise<{ id: string }> {
  const res = await fetch(`${BASE}/blackout-periods`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to create blackout period');
  return res.json() as Promise<{ id: string }>;
}
