import { expect, type Locator } from '@playwright/test';
import { BasePage } from '../BasePage';
import { DataTable } from '../components/DataTable';
import { Form } from '../components/Form';

/** PIM → Employee List: filter form + results table + row actions. */
export class EmployeeListPage extends BasePage {
  protected readonly path = '/web/index.php/pim/viewEmployeeList';

  readonly heading: Locator = this.page.getByRole('heading', { name: 'Employee Information' });
  readonly addButton: Locator = this.page.getByRole('button', { name: 'Add' });
  readonly filters = new Form(this.page, this.page.locator('.oxd-table-filter'));
  readonly table = new DataTable(this.page);

  override async waitForReady(): Promise<void> {
    await expect(this.heading).toBeVisible({ timeout: 30_000 });
    await this.table.waitForResults();
  }

  async searchById(employeeId: string): Promise<void> {
    await this.filters.fill('Employee Id', employeeId);
    await this.search();
  }

  async searchByEmploymentStatus(status: string): Promise<void> {
    await this.filters.select('Employment Status', status);
    await this.search();
  }

  async searchByInclude(option: string): Promise<void> {
    await this.filters.select('Include', option);
    await this.search();
  }

  async search(): Promise<void> {
    await this.submitFilters('Search');
  }

  async reset(): Promise<void> {
    await this.submitFilters('Reset');
  }

  /** Search and Reset both refetch the list; wait for that response, then for the table to settle. */
  private async submitFilters(button: 'Search' | 'Reset'): Promise<void> {
    const employees = this.page.waitForResponse(
      (r) => r.url().includes('/api/v2/pim/employees') && r.request().method() === 'GET',
      { timeout: 45_000 },
    );
    await this.filters.button(button).click();
    await employees;
    await this.table.waitForResults();
  }

  async deleteByEmployeeId(employeeId: string): Promise<void> {
    const row = this.table.rowContaining(employeeId);
    await expect(row).toHaveCount(1);
    await this.table.actionButton(row, 'delete').click();
    await this.page.getByRole('button', { name: 'Yes, Delete' }).click();
    await this.expectToast('Successfully Deleted');
  }

  async openByEmployeeId(employeeId: string): Promise<void> {
    const row = this.table.rowContaining(employeeId);
    await expect(row).toHaveCount(1);
    await row.locator('.oxd-table-cell').nth(1).click();
    await this.page.waitForURL(/viewPersonalDetails/);
  }
}
