import { expect, type Locator } from '@playwright/test';
import { BasePage } from '../BasePage';
import { Form } from '../components/Form';
import type { Employee } from '@data/factories';

/** PIM → Add Employee. Returns the new empNumber from the details URL. */
export class AddEmployeePage extends BasePage {
  protected readonly path = '/web/index.php/pim/addEmployee';

  readonly heading: Locator = this.page.getByRole('heading', { name: 'Add Employee' });
  readonly firstName: Locator = this.page.getByPlaceholder('First Name');
  readonly middleName: Locator = this.page.getByPlaceholder('Middle Name');
  readonly lastName: Locator = this.page.getByPlaceholder('Last Name');
  readonly form = new Form(this.page);
  readonly save: Locator = this.page.getByRole('button', { name: 'Save' });

  override async waitForReady(): Promise<void> {
    await expect(this.heading).toBeVisible({ timeout: 30_000 });
    // the auto-generated employee id arrives asynchronously; wait for it so our fill() is not overwritten
    await expect(this.form.input('Employee Id')).not.toHaveValue('', { timeout: 30_000 });
  }

  async fillEmployee(e: Employee): Promise<void> {
    await this.firstName.fill(e.firstName);
    await this.middleName.fill(e.middleName);
    await this.lastName.fill(e.lastName);
    await this.form.fill('Employee Id', e.employeeId);
  }

  /** Save and return the server-assigned empNumber (…/viewPersonalDetails/empNumber/123). */
  async submit(): Promise<string> {
    await this.save.click();
    await this.expectToast('Successfully Saved');
    await this.page.waitForURL(/viewPersonalDetails\/empNumber\/\d+/, { timeout: 45_000 });
    const match = /empNumber\/(\d+)/.exec(this.page.url());
    if (!match?.[1]) throw new Error(`empNumber not found in ${this.page.url()}`);
    return match[1];
  }

  async create(e: Employee): Promise<string> {
    await this.fillEmployee(e);
    return this.submit();
  }
}
