import { test, expect } from '@playwright/test';
import { env } from '@config/env';

/**
 * M1 smoke: proves the toolchain end to end (config → env → browser → assertion)
 * on all three engines. Page Objects and fixtures arrive in M2; this spec is
 * deliberately plain so the scaffold can be verified on its own.
 */
test.describe('Smoke', { tag: '@smoke' }, () => {
  test('login page loads with the sign-in form', async ({ page }) => {
    await page.goto('/web/index.php/auth/login');

    await expect(page).toHaveTitle(/OrangeHRM/);
    await expect(page.getByRole('heading', { name: 'Login' })).toBeVisible();
    await expect(page.getByPlaceholder('Username')).toBeVisible();
    await expect(page.getByPlaceholder('Password')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Login' })).toBeEnabled();
  });

  test('valid credentials land on the dashboard', async ({ page }) => {
    await page.goto('/web/index.php/auth/login');

    await page.getByPlaceholder('Username').fill(env.APP_USERNAME);
    await page.getByPlaceholder('Password').fill(env.APP_PASSWORD);
    await page.getByRole('button', { name: 'Login' }).click();

    // the demo server can take >10s under parallel load: wait on navigation (30s) before asserting
    await page.waitForURL(/dashboard/);
    await expect(page).toHaveURL(/dashboard/);
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  });
});
