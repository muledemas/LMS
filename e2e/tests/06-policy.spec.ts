import { test, expect } from '@playwright/test';
import * as path from 'path';
import { getToken } from '../helpers/get-token';

test.use({ storageState: path.join(__dirname, '..', '.auth', 'hradmin.json') });

const BACKEND = 'http://localhost:3001';

test.describe('Policy Configuration — HR Admin', () => {
  test.beforeAll(async ({ request }) => {
    // Seed one leave type config so the list is non-empty
    const token = getToken('hradmin');
    await request.put(`${BACKEND}/api/policy/leave-types`, {
      headers: {
        Authorization:  `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      data: {
        leaveType:               'Annual',
        defaultEntitlementDays:  20,
        maxBalance:              30,
        active:                  true,
      },
    });
  });

  test('shows the Policy Configuration section', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'policy', exact: true }).click();

    await expect(page.getByRole('region', { name: 'Policy configuration' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Leave Type Configuration/i })).toBeVisible();
  });

  test('lists the seeded Annual leave type config', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'policy', exact: true }).click();

    const section = page.getByRole('region', { name: 'Policy configuration' });
    await expect(section.getByText(/Annual/)).toBeVisible();
    await expect(section.getByText(/20/)).toBeVisible();
  });

  test('can toggle the active state of a leave type', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'policy', exact: true }).click();

    const section = page.getByRole('region', { name: 'Policy configuration' });
    const toggleBtn = section.getByRole('button', { name: /Deactivate Annual/i });
    await expect(toggleBtn).toBeVisible();
    await toggleBtn.click();

    // After deactivate, button label flips to Activate
    await expect(section.getByRole('button', { name: /Activate Annual/i })).toBeVisible();
  });
});
