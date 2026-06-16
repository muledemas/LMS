import type { LeaveBalance, LeaveTransaction } from '../types/balance';

const BASE = '/api/balances';

function authHeaders(): HeadersInit {
  const token = localStorage.getItem('token');
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
}

export async function getLeaveBalances(): Promise<LeaveBalance[]> {
  const res = await fetch(BASE, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to fetch balances');
  return res.json() as Promise<LeaveBalance[]>;
}

export async function getLeaveTransactions(): Promise<LeaveTransaction[]> {
  const res = await fetch(`${BASE}/transactions`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to fetch transactions');
  return res.json() as Promise<LeaveTransaction[]>;
}
