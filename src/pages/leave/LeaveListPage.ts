import { expect, type Locator } from '@playwright/test';
import { BasePage } from '../BasePage';
import { DataTable } from '../components/DataTable';
import { Form } from '../components/Form';

/** Leave → Leave List. */
export class LeaveListPage extends BasePage {
  protected readonly path = '/web/index.php/leave/viewLeaveList';

  readonly heading: Locator = this.page.getByRole('heading', { name: 'Leave List' });
  readonly filters = new Form(this.page, this.page.locator('.oxd-table-filter'));
  readonly statusChips: Locator = this.page.locator('.oxd-table-filter .oxd-chip');
  readonly table = new DataTable(this.page);

  override async waitForReady(): Promise<void> {
    await expect(this.heading).toBeVisible({ timeout: 30_000 });
    await this.table.waitForResults();
  }

  async search(): Promise<void> {
    await this.filters.button('Search').click();
    await expect(this.spinner).toHaveCount(0, { timeout: 30_000 });
    await this.table.waitForResults();
  }

  async reset(): Promise<void> {
    await this.filters.button('Reset').click();
    await this.table.waitForResults();
  }
}
