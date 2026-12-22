import { test, expect } from '@fixtures/api';
import { BookingSchema } from '@api/schemas/booking';

/**
 * Contract check against live data: whatever bookings exist on the shared
 * server right now, a sample of them must still match our schema.
 */
test.describe('restful-booker · contract', { tag: '@regression' }, () => {
  test('a sample of existing bookings matches the Booking schema', async ({ bookings }) => {
    const ids = await bookings.ids();
    expect(ids.length).toBeGreaterThan(0);

    const sample = ids.slice(0, 5);
    const results = await Promise.all(
      sample.map(async (id) => {
        const res = await bookings.getRaw(id);
        // a booking can be deleted by another client between the list and the read
        if (res.status() === 404) return { id, ok: true as const, skipped: true };
        const parsed = BookingSchema.safeParse(await res.json());
        return { id, ok: parsed.success, issues: parsed.success ? [] : parsed.error.issues };
      }),
    );

    const violations = results.filter((r) => !r.ok);
    expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
  });
});
