import { type Locator, type Page } from '@playwright/test';

/** Top bar: breadcrumb title and the user dropdown (About / Support / Change Password / Logout). */
export class TopBar {
  readonly root: Locator;
  readonly title: Locator;
  readonly userMenu: Locator;
  readonly userName: Locator;

  constructor(private readonly page: Page) {
    this.root = page.locator('.oxd-topbar');
    this.title = this.root.locator('.oxd-topbar-header-breadcrumb h6').first();
    this.userMenu = this.root.locator('.oxd-userdropdown-tab');
    this.userName = this.root.locator('.oxd-userdropdown-name');
  }

  async openUserMenu(): Promise<void> {
    await this.userMenu.click();
    await this.page.getByRole('menuitem', { name: 'Logout' }).waitFor();
  }

  async logout(): Promise<void> {
    await this.openUserMenu();
    await this.page.getByRole('menuitem', { name: 'Logout' }).click();
    await this.page.waitForURL(/auth\/login/);
  }
}
