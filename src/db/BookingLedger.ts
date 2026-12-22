import { z } from 'zod';
import type { Database } from './Database';
import type { Booking } from '@api/schemas/booking';

/**
 * Repository for the booking ledger: the test's own system of record for what
 * it created on the API. Reconciliation tests compare SQL aggregates here with
 * what the API reports, the same way a reporting DB is checked against a
 * source system in a real project.
 */
export const LedgerRow = z.object({
  booking_id: z.number().int(),
  run_tag: z.string(),
  firstname: z.string(),
  lastname: z.string(),
  totalprice: z.number().int(),
  depositpaid: z.number().int().min(0).max(1),
  checkin: z.string(),
  checkout: z.string(),
  additionalneeds: z.string().nullable(),
  created_at: z.string(),
  deleted_at: z.string().nullable(),
});
export type LedgerRow = z.infer<typeof LedgerRow>;

export const LedgerSummary = z.object({
  bookings: z.number().int(),
  total_price: z.number().int(),
  deposits_paid: z.number().int(),
  avg_nights: z.number(),
});
export type LedgerSummary = z.infer<typeof LedgerSummary>;

export class BookingLedger {
  constructor(private readonly db: Database) {}

  record(bookingId: number, runTag: string, b: Booking): void {
    this.db.run(
      `INSERT INTO booking_ledger
         (booking_id, run_tag, firstname, lastname, totalprice, depositpaid, checkin, checkout, additionalneeds)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      bookingId,
      runTag,
      b.firstname,
      b.lastname,
      b.totalprice,
      b.depositpaid ? 1 : 0,
      b.bookingdates.checkin,
      b.bookingdates.checkout,
      b.additionalneeds ?? null,
    );
  }

  markDeleted(bookingId: number): void {
    this.db.run(
      `UPDATE booking_ledger SET deleted_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE booking_id = ?`,
      bookingId,
    );
  }

  active(runTag: string): LedgerRow[] {
    return this.db.all(
      LedgerRow,
      'SELECT * FROM booking_ledger WHERE run_tag = ? AND deleted_at IS NULL ORDER BY booking_id',
      runTag,
    );
  }

  /** The SQL side of the reconciliation: aggregates over everything still active for this run. */
  summary(runTag: string): LedgerSummary {
    return this.db.one(
      LedgerSummary,
      `SELECT COUNT(*)                                   AS bookings,
              COALESCE(SUM(totalprice), 0)               AS total_price,
              COALESCE(SUM(depositpaid), 0)              AS deposits_paid,
              COALESCE(AVG(julianday(checkout) - julianday(checkin)), 0) AS avg_nights
         FROM booking_ledger
        WHERE run_tag = ? AND deleted_at IS NULL`,
      runTag,
    );
  }

  /** Convert API bookings to the same shape as `LedgerRow` so both sides can be diffed field by field. */
  static fromApi(
    bookingId: number,
    runTag: string,
    b: Booking,
  ): Omit<LedgerRow, 'created_at' | 'deleted_at'> {
    return {
      booking_id: bookingId,
      run_tag: runTag,
      firstname: b.firstname,
      lastname: b.lastname,
      totalprice: b.totalprice,
      depositpaid: b.depositpaid ? 1 : 0,
      checkin: b.bookingdates.checkin,
      checkout: b.bookingdates.checkout,
      additionalneeds: b.additionalneeds ?? null,
    };
  }
}
