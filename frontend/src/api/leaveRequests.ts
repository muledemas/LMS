import { LeaveRequest, SubmitLeaveRequestPayload } from '../types/leaveRequest';

const BASE = '/api/leave-requests';

function authHeaders(): HeadersInit {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error((body as { error: string }).error ?? res.statusText);
  }
  return res.json() as Promise<T>;
}

export async function submitLeaveRequest(payload: SubmitLeaveRequestPayload): Promise<LeaveRequest> {
  const res = await fetch(BASE, {
    method:  'POST',
    headers: authHeaders(),
    body:    JSON.stringify(payload),
  });
  return handleResponse<LeaveRequest>(res);
}

export async function getMyLeaveRequests(): Promise<LeaveRequest[]> {
  const res = await fetch(BASE, { headers: authHeaders() });
  return handleResponse<LeaveRequest[]>(res);
}

export async function approveLeaveRequest(id: string): Promise<void> {
  const res = await fetch(`${BASE}/${id}/approve`, {
    method:  'PATCH',
    headers: authHeaders(),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error((body as { error: string }).error);
  }
}

export async function rejectLeaveRequest(id: string, comment?: string): Promise<void> {
  const res = await fetch(`${BASE}/${id}/reject`, {
    method:  'PATCH',
    headers: authHeaders(),
    body:    JSON.stringify({ comment }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error((body as { error: string }).error);
  }
}

export async function cancelLeaveRequest(id: string): Promise<void> {
  const res = await fetch(`${BASE}/${id}`, {
    method:  'DELETE',
    headers: authHeaders(),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error((body as { error: string }).error);
  }
}

export async function delegateApproval(id: string, delegateId: string): Promise<void> {
  const res = await fetch(`${BASE}/${id}/delegate`, {
    method:  'PATCH',
    headers: authHeaders(),
    body:    JSON.stringify({ delegateId }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error((body as { error: string }).error);
  }
}
