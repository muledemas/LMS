import { test, expect } from '@playwright/test';
import * as path from 'path';

test.use({ storageState: path.join(__dirname, '..', '.auth', 'employee.json') });

// 2027-03-01 (Mon) → 2027-03-03 (Wed) = 3 working days
const START = '2027-03-01';
const END   = '2027-03-03';

test.describe('Leave Request — Employee', () => {
  test('fills and submits the leave request form', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'request', exact: true }).click();

    await expect(page.getByRole('form', { name: 'Leave request form' })).toBeVisible();
    await page.getByLabel('Leave type').selectOption('Annual');
    await page.getByLabel('Start date').fill(START);
    await page.getByLabel('End date').fill(END);
    await page.getByRole('button', { name: /Submit request/i }).click();

    // onSuccess() redirects to dashboard — wait for leave list to appear
    const list = page.getByRole('list', { name: 'Your leave requests' });
    await expect(list).toBeVisible();

    // The new request should appear
    await expect(list.getByText(/Annual/)).toBeVisible();
    await expect(list.getByText(/Pending/)).toBeVisible();
  });

  test('shows a cancel button for the pending request', async ({ page }) => {
    await page.goto('/');
    const list = page.getByRole('list', { name: 'Your leave requests' });
    await expect(list).toBeVisible();
    await expect(list.getByRole('button', { name: /Cancel/i }).first()).toBeVisible();
  });

  test('shows validation error when balance is insufficient', async ({ page }) => {
    // Request 25 days when only 17 remain (20 - 3 used by prior test)
    await page.goto('/');
    await page.getByRole('button', { name: 'request', exact: true }).click();

    await page.getByLabel('Leave type').selectOption('Annual');
    await page.getByLabel('Start date').fill('2027-05-03'); // Mon
    await page.getByLabel('End date').fill('2027-05-31');   // Mon → ~21 working days
    await page.getByRole('button', { name: /Submit request/i }).click();

    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByRole('alert')).toContainText(/Insufficient balance/i);
  });
});
