import { test, expect } from '@fixtures/api';
import { booking as makeBooking } from '@data/bookingFactory';

test.describe('restful-booker · negative & security', { tag: '@regression' }, () => {
  test('unknown booking id → 404', async ({ bookings }) => {
    const res = await bookings.getRaw(999_999_999);
    expect(res.status()).toBe(404);
    expect(await res.text()).toBe('Not Found');
  });

  test('update without a token → 403 Forbidden', async ({ bookings, token }) => {
    const { bookingid } = await bookings.create(makeBooking());

    const res = await bookings.updateRaw(bookingid, makeBooking());
    expect(res.status()).toBe(403);

    await bookings.delete(bookingid, token);
  });

  test('update with a forged token → 403 Forbidden', async ({ bookings, token }) => {
    const { bookingid } = await bookings.create(makeBooking());

    const res = await bookings.updateRaw(bookingid, makeBooking(), 'deadbeefdeadbee');
    expect(res.status()).toBe(403);

    await bookings.delete(bookingid, token);
  });

  test('delete without a token → 403 and the booking survives', async ({ bookings, token }) => {
    const { bookingid } = await bookings.create(makeBooking());

    expect((await bookings.deleteRaw(bookingid)).status()).toBe(403);
    expect((await bookings.getRaw(bookingid)).status()).toBe(200);

    await bookings.delete(bookingid, token);
  });

  test('deleting twice → 405 on the second call', async ({ bookings, token }) => {
    const { bookingid } = await bookings.create(makeBooking());
    await bookings.delete(bookingid, token);

    const again = await bookings.deleteRaw(bookingid, token);
    expect(again.status()).toBe(405);
  });

  test('incomplete body is rejected (server answers 500, documented quirk)', async ({ bookings }) => {
    const res = await bookings.createRaw({ firstname: 'OnlyAFirstName' });
    expect(res.status()).toBe(500);
  });
});
