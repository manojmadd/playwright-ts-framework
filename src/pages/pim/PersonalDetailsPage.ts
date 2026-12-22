import { expect, type Locator } from '@playwright/test';
import { BasePage } from '../BasePage';

/** PIM → employee → Personal Details tab. */
export class PersonalDetailsPage extends BasePage {
  protected readonly path = '/web/index.php/pim/viewPersonalDetails/empNumber';

  readonly employeeName: Locator = this.page.locator('.orangehrm-edit-employee-name h6');
  readonly heading: Locator = this.page.getByRole('heading', { name: 'Personal Details' });
  readonly firstName: Locator = this.page.locator('input[name="firstName"]');
  readonly middleName: Locator = this.page.locator('input[name="middleName"]');
  readonly lastName: Locator = this.page.locator('input[name="lastName"]');
  /** First form on the page = names / ids block. */
  readonly detailsForm: Locator = this.page.locator('form').first();

  async open(empNumber: string): Promise<void> {
    await this.page.goto(`${this.path}/${empNumber}`, { waitUntil: 'domcontentloaded' });
    await this.waitForReady();
  }

  override async waitForReady(): Promise<void> {
    await expect(this.heading).toBeVisible({ timeout: 30_000 });
    await expect(this.firstName).not.toHaveValue('', { timeout: 30_000 });
  }

  async updateLastName(lastName: string): Promise<void> {
    await this.lastName.fill(lastName);
    await this.detailsForm.getByRole('button', { name: 'Save' }).click();
    await this.expectToast('Successfully Updated');
  }
}
