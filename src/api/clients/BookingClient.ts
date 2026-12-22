import type { APIResponse } from '@playwright/test';
import { ApiClient } from '../ApiClient';
import {
  BookingIdListSchema,
  BookingSchema,
  CreatedBookingSchema,
  type Booking,
  type CreatedBooking,
} from '../schemas/booking';

export type BookingFilter = Partial<{
  firstname: string;
  lastname: string;
  checkin: string;
  checkout: string;
}>;

/**
 * /booking endpoints. Write operations need the auth token, which restful-booker
 * accepts as a `Cookie: token=…` header (its documented mechanism).
 */
export class BookingClient extends ApiClient {
  private authHeaders(token: string): Record<string, string> {
    return { Cookie: `token=${token}` };
  }

  async create(booking: Booking): Promise<CreatedBooking> {
    const res = await this.request.post('/booking', { data: booking });
    return this.parse(res, CreatedBookingSchema);
  }

  async get(id: number): Promise<Booking> {
    const res = await this.request.get(`/booking/${id}`);
    return this.parse(res, BookingSchema);
  }

  /** Raw response for negative tests (404 bodies are plain text, not JSON). */
  getRaw(id: number): Promise<APIResponse> {
    return this.request.get(`/booking/${id}`);
  }

  async ids(filter: BookingFilter = {}): Promise<number[]> {
    const res = await this.request.get('/booking', { params: filter });
    return (await this.parse(res, BookingIdListSchema)).map((b) => b.bookingid);
  }

  async update(id: number, booking: Booking, token: string): Promise<Booking> {
    const res = await this.request.put(`/booking/${id}`, { data: booking, headers: this.authHeaders(token) });
    return this.parse(res, BookingSchema);
  }

  async patch(id: number, changes: Partial<Booking>, token: string): Promise<Booking> {
    const res = await this.request.patch(`/booking/${id}`, {
      data: changes,
      headers: this.authHeaders(token),
    });
    return this.parse(res, BookingSchema);
  }

  updateRaw(id: number, booking: Booking, token?: string): Promise<APIResponse> {
    return this.request.put(`/booking/${id}`, {
      data: booking,
      headers: token ? this.authHeaders(token) : {},
    });
  }

  /** restful-booker answers 201 Created to a successful DELETE (documented quirk). */
  async delete(id: number, token: string): Promise<void> {
    const res = await this.request.delete(`/booking/${id}`, { headers: this.authHeaders(token) });
    if (res.status() !== 201) {
      throw new Error(`DELETE /booking/${id} expected 201, got ${res.status()} ${await res.text()}`);
    }
  }

  deleteRaw(id: number, token?: string): Promise<APIResponse> {
    return this.request.delete(`/booking/${id}`, { headers: token ? this.authHeaders(token) : {} });
  }

  createRaw(body: unknown): Promise<APIResponse> {
    return this.request.post('/booking', { data: body });
  }
}
