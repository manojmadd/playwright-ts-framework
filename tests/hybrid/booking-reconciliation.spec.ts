import { test, expect } from '@fixtures/db';
import { booking as makeBooking } from '@data/bookingFactory';
import { BookingLedger } from '@db/BookingLedger';

/**
 * Hybrid API ↔ DB reconciliation.
 *
 * Flow: create bookings on the API → record each in the SQLite ledger →
 * read the API back independently (list filter + per-id GET) → compare
 * field by field AND compare SQL aggregates (count, sum, avg nights) with
 * the same figures computed from API data → delete, mark deleted, prove both
 * sides are empty.
 */
test.describe('Hybrid · API ↔ SQLite reconciliation', { tag: '@regression' }, () => {
  test('ledger matches the API record for record and in aggregate', async ({
    bookings,
    ledger,
    runTag,
    token,
  }) => {
    // one family name per test so the API list filter returns only our rows
    const lastname = `Ledger${runTag.slice(-6)}`;
    const planned = [
      makeBooking({ lastname, totalprice: 100, depositpaid: true }),
      makeBooking({ lastname, totalprice: 250, depositpaid: false }),
      makeBooking({ lastname, totalprice: 75, depositpaid: true }),
    ];

    await test.step('create on the API and record in the ledger', async () => {
      for (const b of planned) {
        const created = await bookings.create(b);
        ledger.record(created.bookingid, runTag, b);
      }
      expect(ledger.active(runTag)).toHaveLength(planned.length);
    });

    const apiRows = await test.step('read the API back independently', async () => {
      const ids = await bookings.ids({ lastname });
      const rows = await Promise.all(
        ids.map(async (id) => BookingLedger.fromApi(id, runTag, await bookings.get(id))),
      );
      return rows.sort((a, b) => a.booking_id - b.booking_id);
    });

    await test.step('record-level reconciliation', () => {
      const dbRows = ledger.active(runTag).map(({ created_at: _c, deleted_at: _d, ...rest }) => rest);
      expect(apiRows).toEqual(dbRows);
    });

    await test.step('aggregate reconciliation (SQL vs API)', () => {
      const sql = ledger.summary(runTag);
      const nights = (r: { checkin: string; checkout: string }) =>
        (Date.parse(r.checkout) - Date.parse(r.checkin)) / 86_400_000;
      expect(sql).toEqual({
        bookings: apiRows.length,
        total_price: apiRows.reduce((s, r) => s + r.totalprice, 0),
        deposits_paid: apiRows.filter((r) => r.depositpaid === 1).length,
        avg_nights: apiRows.reduce((s, r) => s + nights(r), 0) / apiRows.length,
      });
      expect(sql.total_price).toBe(425);
      expect(sql.deposits_paid).toBe(2);
    });

    await test.step('delete on the API, mark in the ledger, both sides empty', async () => {
      for (const r of apiRows) {
        await bookings.delete(r.booking_id, token);
        ledger.markDeleted(r.booking_id);
      }
      expect(ledger.active(runTag)).toEqual([]);
      expect(ledger.summary(runTag).bookings).toBe(0);
      expect(await bookings.ids({ lastname })).toEqual([]);
    });
  });

  test('a drifted ledger row is detected', async ({ bookings, ledger, runTag, token, db }) => {
    const b = makeBooking({ totalprice: 300 });
    const { bookingid } = await bookings.create(b);
    ledger.record(bookingid, runTag, b);

    // simulate a downstream drift: the ledger says 999, the source system says 300
    db.run('UPDATE booking_ledger SET totalprice = 999 WHERE booking_id = ?', bookingid);

    const api = BookingLedger.fromApi(bookingid, runTag, await bookings.get(bookingid));
    const [row] = ledger.active(runTag);
    expect(row?.totalprice).toBe(999);
    expect(api.totalprice).toBe(300);
    expect(api.totalprice).not.toBe(row?.totalprice);

    await bookings.delete(bookingid, token);
    ledger.markDeleted(bookingid);
  });
});
