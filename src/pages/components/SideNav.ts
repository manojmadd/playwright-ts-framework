import { expect, type Locator, type Page } from '@playwright/test';

export type MenuItem =
  | 'Admin'
  | 'PIM'
  | 'Leave'
  | 'Time'
  | 'Recruitment'
  | 'My Info'
  | 'Performance'
  | 'Dashboard'
  | 'Directory'
  | 'Maintenance'
  | 'Claim'
  | 'Buzz';

/** Left-hand main menu, present on every authenticated page. */
export class SideNav {
  readonly root: Locator;
  readonly search: Locator;

  constructor(private readonly page: Page) {
    this.root = page.locator('.oxd-sidepanel');
    this.search = this.root.getByPlaceholder('Search');
  }

  item(name: MenuItem): Locator {
    return this.root.getByRole('link', { name, exact: true });
  }

  async open(name: MenuItem): Promise<void> {
    await this.item(name).click();
    // a module switch is a full page load on the demo server: allow the same budget as login
    await expect(this.page.locator('.oxd-topbar-header-breadcrumb h6').first()).toHaveText(name, {
      timeout: 45_000,
    });
  }

  async filter(text: string): Promise<void> {
    await this.search.fill(text);
  }

  async visibleItems(): Promise<string[]> {
    return this.root.locator('.oxd-main-menu-item').allInnerTexts();
  }
}
