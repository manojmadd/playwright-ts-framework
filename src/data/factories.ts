import { faker } from '@faker-js/faker';

/**
 * Test-data builders. Every record is unique (parallel-safe across browsers
 * and workers) and carries a "PW" prefix so leftovers on the shared demo
 * server are recognisable and can be swept.
 */
export const DATA_PREFIX = 'Pw';

export type Employee = {
  firstName: string;
  middleName: string;
  lastName: string;
  employeeId: string;
};

export function employee(overrides: Partial<Employee> = {}): Employee {
  return {
    firstName: `${DATA_PREFIX}${faker.person.firstName()}`.slice(0, 30),
    middleName: faker.person.middleName().slice(0, 30),
    lastName: faker.person.lastName().slice(0, 30),
    // OrangeHRM employee ids are max 10 chars and must be unique
    employeeId: `PW${faker.string.numeric(8)}`,
    ...overrides,
  };
}

export const fullName = (e: Employee): string =>
  `${e.firstName} ${e.middleName} ${e.lastName}`.replace(/\s+/g, ' ');
