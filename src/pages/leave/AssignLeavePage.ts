import { expect, type Locator } from '@playwright/test';
import { BasePage } from '../BasePage';
import { Form } from '../components/Form';

/** Leave → Assign Leave (admin assigns leave to an employee). */
export class AssignLeavePage extends BasePage {
  protected readonly path = '/web/index.php/leave/assignLeave';

  readonly heading: Locator = this.page.getByRole('heading', { name: 'Assign Leave' });
  readonly form = new Form(this.page);
  readonly assign: Locator = this.page.getByRole('button', { name: 'Assign' });
  readonly employeeSuggestions: Locator = this.page.locator('.oxd-autocomplete-dropdown [role="option"]');

  override async waitForReady(): Promise<void> {
    await expect(this.heading).toBeVisible({ timeout: 30_000 });
    await expect(this.assign).toBeVisible();
  }
}
