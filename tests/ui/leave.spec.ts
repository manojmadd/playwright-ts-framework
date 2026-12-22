import { test, expect } from '@fixtures/test';

/**
 * Leave module smoke/regression. Leave balances on the demo server are not
 * predictable, so these tests cover the filters, defaults and validation,
 * which are stable regardless of data.
 */
test.describe('Leave', { tag: '@regression' }, () => {
  test('leave list opens with the default status filter', { tag: '@smoke' }, async ({ leaveList }) => {
    await leaveList.goto();
    await expect(leaveList.statusChips).toHaveCount(1);
    await expect(leaveList.statusChips.first()).toHaveText(/Pending Approval/);
    await expect(leaveList.filters.input('From Date')).not.toHaveValue('');
    await expect(leaveList.filters.input('To Date')).not.toHaveValue('');
  });

  test('clearing the date range shows a Required validation', async ({ leaveList }) => {
    await leaveList.goto();
    await leaveList.filters.input('From Date').fill('');
    await leaveList.filters.button('Search').click();
    await expect(leaveList.filters.error('From Date')).toHaveText('Required');
  });

  test('assign leave validates required fields', async ({ assignLeave }) => {
    await assignLeave.goto();
    await assignLeave.assign.click();
    await expect(assignLeave.form.error('Employee Name')).toHaveText('Required');
    await expect(assignLeave.form.error('Leave Type')).toHaveText('Required');
  });

  test('assign leave suggests employees in the name autocomplete', async ({ assignLeave }) => {
    await assignLeave.goto();
    await assignLeave.form.input('Employee Name').fill('a');
    await expect(assignLeave.employeeSuggestions.first()).toBeVisible({ timeout: 30_000 });
  });
});
