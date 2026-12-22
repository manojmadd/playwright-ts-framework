import { expect, type Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export class LoginPage extends BasePage {
  protected readonly path = '/web/index.php/auth/login';

  readonly heading: Locator = this.page.getByRole('heading', { name: 'Login' });
  readonly username: Locator = this.page.getByPlaceholder('Username');
  readonly password: Locator = this.page.getByPlaceholder('Password');
  readonly submit: Locator = this.page.getByRole('button', { name: 'Login' });
  readonly forgotPassword: Locator = this.page.getByText('Forgot your password?');
  /** Red banner shown for wrong credentials. */
  readonly errorAlert: Locator = this.page.locator('.oxd-alert-content-text');
  /** Inline "Required" messages under empty fields. */
  readonly fieldErrors: Locator = this.page.locator('.oxd-input-group__message');

  async login(username: string, password: string): Promise<void> {
    await this.username.fill(username);
    await this.password.fill(password);
    await this.submit.click();
  }

  /** Happy path: fills, submits and waits for the dashboard route. */
  async loginExpectingSuccess(username: string, password: string): Promise<void> {
    await this.login(username, password);
    await this.page.waitForURL(/dashboard/, { timeout: 45_000 });
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible();
    await expect(this.username).toBeVisible();
    await expect(this.password).toBeVisible();
    await expect(this.submit).toBeEnabled();
  }

  async expectError(text: string | RegExp): Promise<void> {
    // the banner arrives after the auth round-trip; the demo server is slow under load
    await expect(this.errorAlert).toHaveText(text, { timeout: 30_000 });
  }
}
