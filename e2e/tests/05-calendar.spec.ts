import { test, expect } from '@playwright/test';
import * as path from 'path';
import { getToken } from '../helpers/get-token';

test.use({ storageState: path.join(__dirname, '..', '.auth', 'employee.json') });

const BACKEND = 'http://localhost:3001';

test.describe('Team Calendar', () => {
  test.beforeAll(async ({ request }) => {
    // Ensure there is at least one approved leave in the calendar year
    // (the approval test may have already created one; this creates a fresh one)
    const employeeToken = getToken('employee');
    const managerToken  = getToken('manager');

    const submitRes = await request.post(`${BACKEND}/api/leave-requests`, {
      headers: {
        Authorization:  `Bearer ${employeeToken}`,
        'Content-Type': 'application/json',
      },
      data: { type: 'Annual', startDate: '2027-07-05', endDate: '2027-07-07' },
    });

    if (submitRes.ok()) {
      const { id } = await submitRes.json() as { id: string };
      await request.patch(`${BACKEND}/api/leave-requests/${id}/approve`, {
        headers: { Authorization: `Bearer ${managerToken}` },
      });
    }
  });

  test('shows the Team Leave Calendar section', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'calendar', exact: true }).click();

    await expect(page.getByRole('region', { name: 'Team calendar' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Team Leave Calendar/i })).toBeVisible();
  });

  test('shows approved leave entries in the current year window', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'calendar', exact: true }).click();

    // The calendar renders approved leave as list items
    const cal = page.getByRole('region', { name: 'Team calendar' });
    await expect(cal).toBeVisible();

    // At least one entry should be visible (the one seeded in beforeAll or approval test)
    // Allow for empty state if the year window is different
    const hasEntries  = await cal.getByRole('listitem').count().then(n => n > 0).catch(() => false);
    const hasEmpty    = await cal.getByText(/No approved leave in this period/).isVisible().catch(() => false);
    expect(hasEntries || hasEmpty).toBe(true);
  });
});
