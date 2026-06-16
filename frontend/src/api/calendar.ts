import type { CalendarEntry, CoverageResult, PublicHoliday } from '../types/calendar';

const BASE = '/api/calendar';

function authHeaders(): HeadersInit {
  const token = localStorage.getItem('token');
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
}

export async function getTeamCalendar(from: string, to: string): Promise<CalendarEntry[]> {
  const res = await fetch(`${BASE}/team?from=${from}&to=${to}`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to fetch team calendar');
  return res.json() as Promise<CalendarEntry[]>;
}

export async function getPublicHolidays(year: number, locale: string): Promise<PublicHoliday[]> {
  const res = await fetch(`${BASE}/holidays?year=${year}&locale=${locale}`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to fetch public holidays');
  return res.json() as Promise<PublicHoliday[]>;
}

export async function checkCoverage(
  startDate: string, endDate: string, threshold?: number,
): Promise<CoverageResult> {
  const params = new URLSearchParams({ startDate, endDate });
  if (threshold !== undefined) params.set('threshold', String(threshold));
  const res = await fetch(`${BASE}/coverage?${params}`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to check coverage');
  return res.json() as Promise<CoverageResult>;
}
