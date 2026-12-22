import { test, expect } from '@fixtures/test';
import { employee, fullName } from '@data/factories';

/**
 * One employee's life cycle on the shared demo server: create → find → update → delete.
 * The steps share state on purpose, so they run serially inside one worker; each
 * browser project still gets its own unique employee (faker + PW prefix).
 */
test.describe('PIM · employee CRUD', { tag: '@regression' }, () => {
  test.describe.configure({ mode: 'serial' });

  const person = employee();
  let empNumber = '';

  test('create an employee from PIM → Add', async ({ addEmployee, personalDetails, log }) => {
    await addEmployee.goto();
    empNumber = await log.step(`create ${person.employeeId}`, () => addEmployee.create(person));

    await personalDetails.waitForReady();
    await expect(personalDetails.employeeName).toHaveText(`${person.firstName} ${person.lastName}`);
    await expect(personalDetails.firstName).toHaveValue(person.firstName);
    await expect(personalDetails.lastName).toHaveValue(person.lastName);
  });

  test('find the employee by id in the list', async ({ employeeList }) => {
    await employeeList.goto();
    await employeeList.searchById(person.employeeId);

    await expect(employeeList.table.rows).toHaveCount(1);
    const row = employeeList.table.rows.first();
    expect(await employeeList.table.cell(row, 'Id')).toBe(person.employeeId);
    expect(await employeeList.table.cell(row, 'First')).toBe(`${person.firstName} ${person.middleName}`);
    expect(await employeeList.table.cell(row, 'Last Name')).toBe(person.lastName);
  });

  test('update the last name on personal details', async ({ personalDetails, employeeList }) => {
    const newLast = `${person.lastName}Upd`;
    await personalDetails.open(empNumber);
    await personalDetails.updateLastName(newLast);

    // the header name is not re-rendered in place; a fresh load proves the server has the change
    await personalDetails.open(empNumber);
    await expect(personalDetails.lastName).toHaveValue(newLast);
    await expect(personalDetails.employeeName).toHaveText(`${person.firstName} ${newLast}`);

    await employeeList.goto();
    await employeeList.searchById(person.employeeId);
    expect(await employeeList.table.cell(employeeList.table.rows.first(), 'Last Name')).toBe(newLast);
    person.lastName = newLast;
  });

  test('delete the employee and confirm it is gone', async ({ employeeList }) => {
    await employeeList.goto();
    await employeeList.searchById(person.employeeId);
    await employeeList.deleteByEmployeeId(person.employeeId);

    await employeeList.searchById(person.employeeId);
    await expect(employeeList.table.noRecords).toBeVisible();
    expect(await employeeList.table.recordCount(), `${fullName(person)} should be deleted`).toBe(0);
  });
});
