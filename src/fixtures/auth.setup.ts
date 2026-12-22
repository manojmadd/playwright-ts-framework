import { test as setup, expect } from '@playwright/test';
import { env } from '@config/env';
import { LoginPage } from '@pages/LoginPage';
import { STORAGE_STATE } from '@config/paths';

/**
 * Runs once (project "setup") before the browser projects.
 * Logs in and saves cookies + localStorage to STORAGE_STATE; every UI test
 * then starts already authenticated. Login itself is covered by login.spec.ts.
 */
setup('authenticate as the demo admin', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.loginExpectingSuccess(env.APP_USERNAME, env.APP_PASSWORD);
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();

  await page.context().storageState({ path: STORAGE_STATE });
});
