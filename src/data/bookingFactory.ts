import { faker } from '@faker-js/faker';
import type { Booking } from '@api/schemas/booking';
import { DATA_PREFIX } from './factories';

const iso = (d: Date): string => d.toISOString().slice(0, 10);

/** Unique, valid booking. Names carry the PW prefix so our records are filterable on the shared server. */
export function booking(overrides: Partial<Booking> = {}): Booking {
  const checkin = faker.date.soon({ days: 60 });
  const checkout = new Date(checkin.getTime() + faker.number.int({ min: 1, max: 7 }) * 86_400_000);
  return {
    firstname: `${DATA_PREFIX}${faker.person.firstName()}`,
    lastname: `${faker.person.lastName()}${faker.string.alphanumeric(4)}`,
    totalprice: faker.number.int({ min: 50, max: 999 }),
    depositpaid: faker.datatype.boolean(),
    bookingdates: { checkin: iso(checkin), checkout: iso(checkout) },
    additionalneeds: faker.helpers.arrayElement(['Breakfast', 'Late checkout', 'Parking', 'None']),
    ...overrides,
  };
}
