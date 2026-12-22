import { expect, type Locator, type Page } from '@playwright/test';

/**
 * OrangeHRM form controls are custom (no native <select>, autocomplete inputs,
 * label text not linked to inputs), so tests address fields by their label
 * through this helper instead of brittle CSS paths.
 */
export class Form {
  constructor(
    private readonly page: Page,
    private readonly root: Locator = page.locator('form, .oxd-table-filter').first(),
  ) {}

  /** The .oxd-input-group wrapper whose label text matches exactly. */
  group(label: string): Locator {
    return this.root.locator('.oxd-input-group').filter({
      has: this.page.locator('label', { hasText: new RegExp(`^${escape(label)}\\s*\\*?$`) }),
    });
  }

  input(label: string): Locator {
    return this.group(label).locator('input, textarea').first();
  }

  async fill(label: string, value: string): Promise<void> {
    await this.input(label).fill(value);
  }

  /** Custom dropdown: click the control, pick the option by text. */
  async select(label: string, option: string): Promise<void> {
    await this.group(label).locator('.oxd-select-text').click();
    await this.page.getByRole('option', { name: option, exact: true }).click();
    await expect(this.group(label).locator('.oxd-select-text-input')).toHaveText(option);
  }

  async selectedValue(label: string): Promise<string> {
    return (await this.group(label).locator('.oxd-select-text-input').innerText()).trim();
  }

  /** Autocomplete ("Type for hints..."): type, wait for suggestions, pick the first matching. */
  async autocomplete(label: string, text: string, option: string | RegExp = text): Promise<void> {
    await this.input(label).fill(text);
    const suggestions = this.page.locator('.oxd-autocomplete-dropdown [role="option"]');
    await expect(suggestions.first()).toBeVisible({ timeout: 30_000 });
    await suggestions.filter({ hasText: option }).first().click();
  }

  /** Inline validation message under a field ("Required", "Should be less than …"). */
  error(label: string): Locator {
    return this.group(label).locator('.oxd-input-group__message');
  }

  errors(): Locator {
    return this.root.locator('.oxd-input-group__message');
  }

  button(name: string): Locator {
    return this.root.getByRole('button', { name, exact: true });
  }
}

function escape(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
