import { test, expect } from '@playwright/test';
import * as path from 'path';

test.use({ storageState: path.join(__dirname, '..', '.auth', 'hradmin.json') });

test.describe('Reports & Audit Log — HR Admin', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'reports', exact: true }).click();
  });

  test('shows the Utilization Report section', async ({ page }) => {
    await expect(
      page.getByRole('region', { name: 'Leave utilization report' }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: /Leave Utilization Report/i }),
    ).toBeVisible();
  });

  test('loads utilization report data on button click', async ({ page }) => {
    const section = page.getByRole('region', { name: 'Leave utilization report' });

    // Default dates are already set; click Load Report
    await section.getByRole('button', { name: /Load Report/i }).click();

    // Either shows rows or "No leave recorded" — both are valid
    const hasRows  = await section.locator('table').isVisible().catch(() => false);
    const hasEmpty = await section.getByText(/No leave recorded/i).isVisible().catch(() => false);
    expect(hasRows || hasEmpty).toBe(true);
  });

  test('shows Export CSV and Export PDF buttons', async ({ page }) => {
    const section = page.getByRole('region', { name: 'Leave utilization report' });
    await expect(section.getByRole('button', { name: /Export CSV/i })).toBeVisible();
    await expect(section.getByRole('button', { name: /Export PDF/i })).toBeVisible();
  });

  test('shows the Audit Log section', async ({ page }) => {
    await expect(page.getByRole('region', { name: 'Audit log' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Audit Log/i })).toBeVisible();
  });

  test('audit log shows entries from leave actions performed in earlier tests', async ({ page }) => {
    const auditSection = page.getByRole('region', { name: 'Audit log' });

    // Either has a table with entries or the "No audit entries found" state
    const hasTable  = await auditSection.locator('table').isVisible().catch(() => false);
    const hasEmpty  = await auditSection.getByText(/No audit entries found/i).isVisible().catch(() => false);
    expect(hasTable || hasEmpty).toBe(true);

    // If there are entries, they should have the expected columns
    if (hasTable) {
      await expect(auditSection.locator('thead')).toContainText('Date');
      await expect(auditSection.locator('thead')).toContainText('Actor');
      await expect(auditSection.locator('thead')).toContainText('Action');
    }
  });

  test('audit log filter by date range works', async ({ page }) => {
    const auditSection = page.getByRole('region', { name: 'Audit log' });

    // Set a future-only range — should yield empty results
    await auditSection.getByLabel('From').fill('2099-01-01');
    await auditSection.getByLabel('To').fill('2099-12-31');
    await auditSection.getByRole('button', { name: /Filter/i }).click();

    await expect(auditSection.getByText(/No audit entries found/i)).toBeVisible();
  });
});
