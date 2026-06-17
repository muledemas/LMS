import { test, expect } from '@playwright/test';
import * as path from 'path';

test.use({ storageState: path.join(__dirname, '..', '.auth', 'employee.json') });

test.describe('Dashboard — Employee', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('shows the Leave Balances section', async ({ page }) => {
    await expect(page.getByRole('region', { name: 'Leave balances' })).toBeVisible();
  });

  test('displays 20 Annual days available', async ({ page }) => {
    await expect(page.getByText(/Annual/)).toBeVisible();
    await expect(page.getByText(/20 day\(s\) available/)).toBeVisible();
  });

  test('shows the leave request list (empty initially)', async ({ page }) => {
    const list = page.getByRole('list', { name: 'Your leave requests' });
    await expect(list).toBeVisible();
    await expect(list.getByText(/No leave requests found/)).toBeVisible();
  });
});
