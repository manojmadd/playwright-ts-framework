import { z } from 'zod';

/**
 * Response contracts for restful-booker. Parsing every response through these
 * turns a silent shape change on the server into a failing test with a precise
 * message ("bookingdates.checkin: expected string"), and gives the specs typed
 * objects instead of `any`.
 */
export const BookingDatesSchema = z.object({
  checkin: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'ISO date yyyy-mm-dd'),
  checkout: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'ISO date yyyy-mm-dd'),
});

export const BookingSchema = z.object({
  firstname: z.string().min(1),
  lastname: z.string().min(1),
  totalprice: z.number().int().nonnegative(),
  depositpaid: z.boolean(),
  bookingdates: BookingDatesSchema,
  additionalneeds: z.string().optional(),
});

export const CreatedBookingSchema = z.object({
  bookingid: z.number().int().positive(),
  booking: BookingSchema,
});

export const BookingIdSchema = z.object({ bookingid: z.number().int().positive() });
export const BookingIdListSchema = z.array(BookingIdSchema);

export const AuthTokenSchema = z.object({ token: z.string().min(1) });
export const AuthFailureSchema = z.object({ reason: z.literal('Bad credentials') });

export type Booking = z.infer<typeof BookingSchema>;
export type BookingDates = z.infer<typeof BookingDatesSchema>;
export type CreatedBooking = z.infer<typeof CreatedBookingSchema>;
