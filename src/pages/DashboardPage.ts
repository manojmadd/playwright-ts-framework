import { expect, type Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export const DASHBOARD_WIDGETS = [
  'Time at Work',
  'My Actions',
  'Quick Launch',
  'Buzz Latest Posts',
  'Employees on Leave Today',
  'Employee Distribution by Sub Unit',
  'Employee Distribution by Location',
] as const;

export type QuickLaunch =
  'Assign Leave' | 'Leave List' | 'Timesheets' | 'Apply Leave' | 'My Leave' | 'My Timesheet';

export class DashboardPage extends BasePage {
  protected readonly path = '/web/index.php/dashboard/index';

  readonly heading: Locator = this.page.getByRole('heading', { name: 'Dashboard' });
  /** One per widget card (the card markup nests .orangehrm-dashboard-widget twice, so count names). */
  readonly widgetNames: Locator = this.page.locator('.orangehrm-dashboard-widget-name');

  widget(name: (typeof DASHBOARD_WIDGETS)[number]): Locator {
    return this.page
      .locator('.orangehrm-dashboard-widget')
      .filter({ has: this.page.locator('.orangehrm-dashboard-widget-name', { hasText: name }) })
      .first();
  }

  quickLaunch(name: QuickLaunch): Locator {
    return this.page.getByRole('button', { name, exact: true });
  }

  /**
   * Widgets load lazily, each behind its own spinner, so the generic "no spinner"
   * wait would block on the slowest chart. Ready = heading + all widget cards present.
   */
  override async waitForReady(): Promise<void> {
    await expect(this.heading).toBeVisible({ timeout: 30_000 });
    await expect(this.widgetNames).toHaveCount(DASHBOARD_WIDGETS.length, { timeout: 30_000 });
  }

  async expectLoaded(): Promise<void> {
    await this.waitForReady();
  }

  async visibleWidgetNames(): Promise<string[]> {
    return (await this.widgetNames.allInnerTexts()).map((t) => t.trim());
  }
}
