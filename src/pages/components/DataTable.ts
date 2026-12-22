import { expect, type Locator, type Page } from '@playwright/test';

/**
 * OrangeHRM's generic list table (.oxd-table). Rows are "cards", header cells
 * give the column names, and an empty result renders "No Records Found".
 * Column access is by header text so tests never hard-code indexes.
 */
export class DataTable {
  readonly root: Locator;
  readonly headerCells: Locator;
  readonly rows: Locator;
  readonly noRecords: Locator;
  readonly recordsFound: Locator;

  constructor(
    private readonly page: Page,
    root: Locator = page.locator('.oxd-table'),
  ) {
    this.root = root;
    this.headerCells = root.locator('.oxd-table-header .oxd-table-header-cell');
    this.rows = root.locator('.oxd-table-body .oxd-table-card');
    // the same text is also shown in a transient toast; the span is the table's own empty state
    this.noRecords = page.locator('span.oxd-text--span', { hasText: 'No Records Found' });
    this.recordsFound = page.locator('.orangehrm-horizontal-padding .oxd-text', { hasText: /Record/ });
  }

  async headers(): Promise<string[]> {
    await expect(this.headerCells.first()).toBeVisible({ timeout: 30_000 });
    return (await this.headerCells.allInnerTexts()).map((t) => t.trim());
  }

  private async columnIndex(header: string): Promise<number> {
    const headers = await this.headers();
    const idx = headers.findIndex((h) => h.toLowerCase().startsWith(header.toLowerCase()));
    if (idx < 0) throw new Error(`Column "${header}" not found. Headers: ${headers.join(' | ')}`);
    return idx;
  }

  /** Row whose cell text matches, e.g. rowContaining('PW123456'). */
  rowContaining(text: string): Locator {
    return this.rows.filter({ hasText: text });
  }

  /** Text of one column for one row. */
  async cell(row: Locator, header: string): Promise<string> {
    const idx = await this.columnIndex(header);
    return (await row.locator('.oxd-table-cell').nth(idx).innerText()).trim();
  }

  /** All values of one column, in order. */
  async column(header: string): Promise<string[]> {
    const idx = await this.columnIndex(header);
    const count = await this.rows.count();
    const values: string[] = [];
    for (let i = 0; i < count; i++) {
      values.push((await this.rows.nth(i).locator('.oxd-table-cell').nth(idx).innerText()).trim());
    }
    return values;
  }

  /** "(12) Records Found" → 12; "No Records Found" → 0. */
  async recordCount(): Promise<number> {
    if (await this.noRecords.isVisible()) return 0;
    const text = await this.recordsFound.innerText();
    const match = /\((\d+)\)/.exec(text);
    return match?.[1] ? Number(match[1]) : await this.rows.count();
  }

  /** Wait for the list to settle: either rows or the empty state. */
  async waitForResults(): Promise<void> {
    await expect(this.rows.first().or(this.noRecords)).toBeVisible({ timeout: 45_000 });
  }

  /** Row actions are icon-only buttons; match the icon, not the position (edit comes first, delete second). */
  actionButton(row: Locator, which: 'delete' | 'edit'): Locator {
    const icon = which === 'delete' ? 'bi-trash' : 'bi-pencil-fill';
    return row.locator(`.oxd-table-cell-actions button:has(i.${icon})`);
  }
}
