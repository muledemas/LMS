import { test, expect } from '@playwright/test';
import * as path from 'path';
import { getToken } from '../helpers/get-token';

// Employee view of the dashboard uses employee storage state
test.use({ storageState: path.join(__dirname, '..', '.auth', 'employee.json') });

const BACKEND = 'http://localhost:3001';
// 2027-04-05 (Mon) → 2027-04-09 (Fri) = 5 working days
const START = '2027-04-05';
const END   = '2027-04-09';

test.describe('Leave Approval — Manager', () => {
  let requestId: string;

  test.beforeAll(async ({ request }) => {
    const employeeToken = getToken('employee');

    // Submit a fresh leave request via API (direct to backend, bypasses Vite proxy)
    const res = await request.post(`${BACKEND}/api/leave-requests`, {
      headers: {
        Authorization:  `Bearer ${employeeToken}`,
        'Content-Type': 'application/json',
      },
      data: { type: 'Annual', startDate: START, endDate: END },
    });

    expect(res.ok(), `Leave request submission failed: ${await res.text()}`).toBeTruthy();
    const body = await res.json() as { id: string };
    requestId = body.id;
  });

  test('manager approves the request — employee sees Approved status', async ({ page, request }) => {
    const managerToken = getToken('manager');

    // Approve via API as manager
    const approveRes = await request.patch(
      `${BACKEND}/api/leave-requests/${requestId}/approve`,
      { headers: { Authorization: `Bearer ${managerToken}` } },
    );
    expect(approveRes.ok(), `Approve failed: ${await approveRes.text()}`).toBeTruthy();

    // Employee navigates to dashboard — should see the request as Approved
    await page.goto('/');
    const list = page.getByRole('list', { name: 'Your leave requests' });
    await expect(list).toBeVisible();
    await expect(list.getByText(/Approved/)).toBeVisible();
  });

  test('manager rejects a separate request — employee sees Rejected status', async ({ page, request }) => {
    const employeeToken = getToken('employee');
    const managerToken  = getToken('manager');

    // Submit another request
    const submitRes = await request.post(`${BACKEND}/api/leave-requests`, {
      headers: {
        Authorization:  `Bearer ${employeeToken}`,
        'Content-Type': 'application/json',
      },
      data: { type: 'Annual', startDate: '2027-06-02', endDate: '2027-06-04' },
    });
    expect(submitRes.ok(), `Submission failed: ${await submitRes.text()}`).toBeTruthy();
    const { id } = await submitRes.json() as { id: string };

    // Reject it
    const rejectRes = await request.patch(
      `${BACKEND}/api/leave-requests/${id}/reject`,
      {
        headers: {
          Authorization:  `Bearer ${managerToken}`,
          'Content-Type': 'application/json',
        },
        data: { comment: 'E2E test rejection' },
      },
    );
    expect(rejectRes.ok(), `Reject failed: ${await rejectRes.text()}`).toBeTruthy();

    // Employee sees Rejected status
    await page.goto('/');
    const list = page.getByRole('list', { name: 'Your leave requests' });
    await expect(list).toBeVisible();
    await expect(list.getByText(/Rejected/)).toBeVisible();
  });
});
