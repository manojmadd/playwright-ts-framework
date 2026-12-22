import { test, expect, noAuth } from '@fixtures/test';

// Login tests must start logged out: ignore the shared storageState for this file.
test.use(noAuth);

test.describe('Login', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test('login page renders the sign-in form', { tag: '@smoke' }, async ({ loginPage, page }) => {
    await expect(page).toHaveTitle(/OrangeHRM/);
    await loginPage.expectLoaded();
    await expect(loginPage.forgotPassword).toBeVisible();
  });

  test(
    'valid credentials land on the dashboard',
    { tag: '@smoke' },
    async ({ loginPage, dashboardPage, config, log }) => {
      await log.step('sign in with the configured user', () =>
        loginPage.loginExpectingSuccess(config.APP_USERNAME, config.APP_PASSWORD),
      );
      await dashboardPage.expectLoaded();
    },
  );

  test(
    'wrong password shows an invalid-credentials error',
    { tag: '@regression' },
    async ({ loginPage, config, page }) => {
      await loginPage.login(config.APP_USERNAME, 'definitely-wrong');
      await loginPage.expectError('Invalid credentials');
      await expect(page).toHaveURL(/auth\/login/);
    },
  );

  test('unknown user shows an invalid-credentials error', { tag: '@regression' }, async ({ loginPage }) => {
    await loginPage.login('no-such-user', 'admin123');
    await loginPage.expectError('Invalid credentials');
  });

  test('empty fields show Required under both inputs', { tag: '@regression' }, async ({ loginPage }) => {
    await loginPage.submit.click();
    await expect(loginPage.fieldErrors).toHaveCount(2);
    await expect(loginPage.fieldErrors).toHaveText(['Required', 'Required']);
  });

  test(
    'logout returns to the login page',
    { tag: '@regression' },
    async ({ loginPage, dashboardPage, topBar, config }) => {
      await loginPage.loginExpectingSuccess(config.APP_USERNAME, config.APP_PASSWORD);
      await dashboardPage.expectLoaded();

      await topBar.logout();
      await loginPage.expectLoaded();
    },
  );
});
