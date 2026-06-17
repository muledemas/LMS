import { test, expect } from '@playwright/test';

test.describe('App shell', () => {
  test('loads and shows the page title', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Leave Management System/);
  });

  test('renders all navigation tabs', async ({ page }) => {
    await page.goto('/');
    const nav = ['dashboard', 'request', 'calendar', 'manager', 'policy', 'reports'];
    for (const label of nav) {
      await expect(page.getByRole('button', { name: label, exact: true })).toBeVisible();
    }
  });

  test('does not show SSO button when OIDC_ISSUER is not configured', async ({ page }) => {
    // In dev, OIDC_ISSUER is unset → /api/auth/sso/available returns { available: false }
    // → SSOLoginButton renders nothing
    await page.goto('/');
    await expect(page.getByRole('button', { name: /sign in with sso/i })).not.toBeVisible();
  });
});
