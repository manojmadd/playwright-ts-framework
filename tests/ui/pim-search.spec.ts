import { test, expect } from '@fixtures/test';
import searchData from '@data/pim-search.json' with { type: 'json' };

/**
 * Data-driven filter checks. The shared demo data changes constantly, so the
 * assertions are about filter *behaviour*, not fixed counts: every returned
 * row must satisfy the filter, or the list must be empty.
 */
test.describe('PIM · employee search filters', { tag: '@regression' }, () => {
  test.beforeEach(async ({ employeeList }) => {
    await employeeList.goto();
  });

  test('list shows the expected columns and a record count', { tag: '@smoke' }, async ({ employeeList }) => {
    expect(await employeeList.table.headers()).toEqual(
      expect.arrayContaining([
        'Id',
        'First (& Middle) Name',
        'Last Name',
        'Job Title',
        'Employment Status',
        'Sub Unit',
        'Supervisor',
        'Actions',
      ]),
    );
    expect(await employeeList.table.recordCount()).toBeGreaterThan(0);
  });

  for (const status of searchData.employmentStatuses) {
    test(`filter by employment status "${status}"`, async ({ employeeList }) => {
      await employeeList.searchByEmploymentStatus(status);

      // the list is paginated; the first page is enough to prove the filter applied.
      // An empty result is also valid (shared demo data): waitForResults() accepted rows OR the empty state.
      const statuses = await employeeList.table.column('Employment Status');
      const mismatches = statuses.filter((s) => s !== status);
      expect(mismatches, 'every row should match the filter').toEqual([]);
    });
  }

  for (const include of searchData.includeOptions) {
    test(`"Include" accepts "${include}" and returns a result set`, async ({ employeeList }) => {
      await employeeList.searchByInclude(include);
      expect(await employeeList.filters.selectedValue('Include')).toBe(include);
      await employeeList.table.waitForResults();
    });
  }

  test('reset clears the filters', async ({ employeeList }) => {
    await employeeList.filters.fill('Employee Id', 'ZZ99999999');
    await employeeList.search();
    await expect(employeeList.table.noRecords).toBeVisible();

    await employeeList.reset();
    await expect(employeeList.filters.input('Employee Id')).toHaveValue('');
    expect(await employeeList.table.recordCount()).toBeGreaterThan(0);
  });
});
