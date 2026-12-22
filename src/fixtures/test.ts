import { test as base, expect, type PlaywrightTestOptions } from '@playwright/test';
import { env } from '@config/env';
import { LoginPage } from '@pages/LoginPage';
import { DashboardPage } from '@pages/DashboardPage';
import { SideNav } from '@pages/components/SideNav';
import { TopBar } from '@pages/components/TopBar';
import { EmployeeListPage } from '@pages/pim/EmployeeListPage';
import { AddEmployeePage } from '@pages/pim/AddEmployeePage';
import { PersonalDetailsPage } from '@pages/pim/PersonalDetailsPage';
import { LeaveListPage } from '@pages/leave/LeaveListPage';
import { AssignLeavePage } from '@pages/leave/AssignLeavePage';
import { Logger } from '@utils/logger';

/**
 * The one `test` every spec imports.
 *
 * Why fixtures instead of `new LoginPage(page)` in each test:
 *  - pages are created lazily, per test, parallel-safe (no shared state)
 *  - specs read like business steps, not wiring
 *  - adding a page object is one line here, zero changes in specs
 */
type Pages = {
  loginPage: LoginPage;
  dashboardPage: DashboardPage;
  sideNav: SideNav;
  topBar: TopBar;
  employeeList: EmployeeListPage;
  addEmployee: AddEmployeePage;
  personalDetails: PersonalDetailsPage;
  leaveList: LeaveListPage;
  assignLeave: AssignLeavePage;
};

type Utils = {
  /** Typed env (BASE_URL, credentials, …) so specs never touch process.env. */
  config: typeof env;
  /** Per-test logger; its lines are attached to the HTML report at teardown. */
  log: Logger;
};

export const test = base.extend<Pages & Utils>({
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  dashboardPage: async ({ page }, use) => use(new DashboardPage(page)),
  sideNav: async ({ page }, use) => use(new SideNav(page)),
  topBar: async ({ page }, use) => use(new TopBar(page)),
  employeeList: async ({ page }, use) => use(new EmployeeListPage(page)),
  addEmployee: async ({ page }, use) => use(new AddEmployeePage(page)),
  personalDetails: async ({ page }, use) => use(new PersonalDetailsPage(page)),
  leaveList: async ({ page }, use) => use(new LeaveListPage(page)),
  assignLeave: async ({ page }, use) => use(new AssignLeavePage(page)),

  // eslint-disable-next-line no-empty-pattern
  config: async ({}, use) => use(env),

  // eslint-disable-next-line no-empty-pattern
  log: async ({}, use, testInfo) => {
    const logger = new Logger(testInfo.title);
    await use(logger);
    await logger.attach();
  },
});

export { expect };

/** Use in specs that must start logged OUT (e.g. the login tests themselves). */
export const noAuth: Pick<PlaywrightTestOptions, 'storageState'> = {
  storageState: { cookies: [], origins: [] },
};
