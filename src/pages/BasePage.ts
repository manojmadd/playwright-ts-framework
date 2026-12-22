import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Everything every OrangeHRM page shares: navigation, the global loading
 * spinner, toasts and the page heading. Pages extend this and expose
 * business actions, never raw selectors, to the tests.
 */
export abstract class BasePage {
  /** Route relative to baseURL, e.g. '/web/index.php/dashboard/index'. */
  protected abstract readonly path: string;

  readonly spinner: Locator;
  readonly toast: Locator;
  readonly pageTitle: Locator;

  constructor(protected readonly page: Page) {
    this.spinner = page.locator('.oxd-loading-spinner');
    this.toast = page.locator('.oxd-toast');
    this.pageTitle = page.locator('.oxd-topbar-header-breadcrumb h6');
  }

  async goto(): Promise<this> {
    // 'load' waits for every asset of the demo app, which can take over 30 s under load; the page's own
    // waitForReady() is the real readiness signal, so only wait for the document here
    await this.page.goto(this.path, { waitUntil: 'domcontentloaded' });
    await this.waitForReady();
    return this;
  }

  /** OrangeHRM renders a spinner on every data load; wait until it is gone. */
  async waitForReady(): Promise<void> {
    await this.page.waitForLoadState('domcontentloaded');
    await expect(this.spinner).toHaveCount(0, { timeout: 30_000 });
  }

  async expectToast(text: string | RegExp): Promise<void> {
    await expect(this.toast).toContainText(text);
  }

  async expectUrl(pattern: RegExp): Promise<void> {
    await this.page.waitForURL(pattern);
    await expect(this.page).toHaveURL(pattern);
  }
}
