import { test, expect } from '@fixtures/api';
import { booking as makeBooking } from '@data/bookingFactory';
import type { Booking } from '@api/schemas/booking';

/**
 * Booking life cycle. Each test creates what it needs and deletes it in the
 * same test, so tests stay independent and the shared server stays clean.
 */
test.describe('restful-booker · booking CRUD', { tag: '@regression' }, () => {
  test('create returns an id and echoes the booking', { tag: '@smoke' }, async ({ bookings, token }) => {
    const data = makeBooking();
    const created = await bookings.create(data);
    expect(created.booking).toEqual(data);

    await bookings.delete(created.bookingid, token);
  });

  test('get returns exactly what was created', async ({ bookings, token }) => {
    const data = makeBooking({ additionalneeds: 'Breakfast' });
    const { bookingid } = await bookings.create(data);

    expect(await bookings.get(bookingid)).toEqual(data);

    await bookings.delete(bookingid, token);
  });

  test('new booking is listed when filtered by name', async ({ bookings, token }) => {
    const data = makeBooking();
    const { bookingid } = await bookings.create(data);

    const ids = await bookings.ids({ firstname: data.firstname, lastname: data.lastname });
    expect(ids).toContain(bookingid);

    await bookings.delete(bookingid, token);
  });

  test('put replaces the whole booking', async ({ bookings, token }) => {
    const { bookingid } = await bookings.create(makeBooking());
    const replacement: Booking = makeBooking({ totalprice: 777, depositpaid: false });

    const updated = await bookings.update(bookingid, replacement, token);
    expect(updated).toEqual(replacement);
    expect(await bookings.get(bookingid)).toEqual(replacement);

    await bookings.delete(bookingid, token);
  });

  test('patch changes only the given fields', async ({ bookings, token }) => {
    const data = makeBooking();
    const { bookingid } = await bookings.create(data);

    const patched = await bookings.patch(
      bookingid,
      { additionalneeds: 'Late checkout', totalprice: 1 },
      token,
    );
    expect(patched).toEqual({ ...data, additionalneeds: 'Late checkout', totalprice: 1 });

    await bookings.delete(bookingid, token);
  });

  test('delete removes the booking (201, then 404 on read)', async ({ bookings, token }) => {
    const { bookingid } = await bookings.create(makeBooking());

    await bookings.delete(bookingid, token);

    const after = await bookings.getRaw(bookingid);
    expect(after.status()).toBe(404);
  });
});
