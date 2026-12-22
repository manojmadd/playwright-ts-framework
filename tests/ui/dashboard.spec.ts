import { test, expect } from '@fixtures/test';
import { DASHBOARD_WIDGETS } from '@pages/DashboardPage';

// Starts authenticated via the saved storageState (project dependency "setup").
test.describe('Dashboard', () => {
  test.beforeEach(async ({ dashboardPage }) => {
    await dashboardPage.goto();
    await dashboardPage.expectLoaded();
  });

  test('opens directly from a saved session', { tag: '@smoke' }, async ({ page, topBar }) => {
    await expect(page).toHaveURL(/dashboard/);
    await expect(topBar.title).toHaveText('Dashboard');
    await expect(topBar.userName).not.toBeEmpty();
  });

  test('shows all dashboard widgets', { tag: '@regression' }, async ({ dashboardPage }) => {
    await expect(dashboardPage.widgetNames).toHaveCount(DASHBOARD_WIDGETS.length);
    for (const name of DASHBOARD_WIDGETS) {
      await expect(dashboardPage.widget(name), `widget "${name}"`).toBeVisible();
    }
  });

  test(
    'quick launch exposes the leave and timesheet shortcuts',
    { tag: '@regression' },
    async ({ dashboardPage }) => {
      for (const name of [
        'Assign Leave',
        'Leave List',
        'Timesheets',
        'Apply Leave',
        'My Leave',
        'My Timesheet',
      ] as const) {
        await expect(dashboardPage.quickLaunch(name), `quick launch "${name}"`).toBeVisible();
      }
    },
  );

  test(
    'side navigation reaches PIM and back',
    { tag: '@regression' },
    async ({ sideNav, page, dashboardPage }) => {
      await sideNav.open('PIM');
      await expect(page).toHaveURL(/pim\/viewEmployeeList/);

      await sideNav.open('Dashboard');
      await dashboardPage.expectLoaded();
    },
  );

  test('menu search filters the side navigation', { tag: '@regression' }, async ({ sideNav }) => {
    await sideNav.filter('Lea');
    await expect(sideNav.item('Leave')).toBeVisible();
    await expect(sideNav.item('PIM')).toBeHidden();
  });
});
