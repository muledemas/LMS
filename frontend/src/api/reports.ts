import type { UtilizationReport, ForecastRow, AuditLogEntry } from '../types/report';

const BASE = '/api/reports';

function authHeaders(): HeadersInit {
  const token = localStorage.getItem('token');
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
}

export async function getUtilizationReport(from: string, to: string): Promise<UtilizationReport> {
  const res = await fetch(`${BASE}/utilization?from=${from}&to=${to}`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to fetch utilization report');
  return res.json() as Promise<UtilizationReport>;
}

export async function getHeadcountForecast(from: string, to: string): Promise<ForecastRow[]> {
  const res = await fetch(`${BASE}/forecast?from=${from}&to=${to}`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to fetch headcount forecast');
  return res.json() as Promise<ForecastRow[]>;
}

export async function exportReport(type: 'utilization', format: 'csv' | 'pdf', from: string, to: string): Promise<Blob> {
  const res = await fetch(
    `${BASE}/export?type=${type}&format=${format}&from=${from}&to=${to}`,
    { headers: authHeaders() },
  );
  if (!res.ok) throw new Error('Failed to export report');
  return res.blob();
}

export async function getAuditLog(filters?: {
  actorId?: string;
  action?: string;
  from?: string;
  to?: string;
}): Promise<AuditLogEntry[]> {
  const params = new URLSearchParams();
  if (filters?.actorId) params.set('actorId', filters.actorId);
  if (filters?.action)  params.set('action',  filters.action);
  if (filters?.from)    params.set('from',     filters.from);
  if (filters?.to)      params.set('to',       filters.to);
  const res = await fetch(`${BASE}/audit-log?${params}`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to fetch audit log');
  return res.json() as Promise<AuditLogEntry[]>;
}
