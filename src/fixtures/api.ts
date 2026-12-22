import { test as base, expect } from '@playwright/test';
import { env } from '@config/env';
import { AuthClient } from '@api/clients/AuthClient';
import { BookingClient } from '@api/clients/BookingClient';

/**
 * API test fixtures. `request` here is Playwright's built-in APIRequestContext,
 * pre-configured with baseURL from the `api` project. The auth token is a
 * worker-scoped fixture: fetched once per worker, shared by its tests.
 */
type ApiFixtures = {
  auth: AuthClient;
  bookings: BookingClient;
};

type ApiWorkerFixtures = {
  /** Valid restful-booker admin token, obtained once per worker. */
  token: string;
};

export const test = base.extend<ApiFixtures, ApiWorkerFixtures>({
  auth: async ({ request }, use) => use(new AuthClient(request)),
  bookings: async ({ request }, use) => use(new BookingClient(request)),

  token: [
    async ({ playwright }, use) => {
      const ctx = await playwright.request.newContext({ baseURL: env.API_URL });
      const token = await new AuthClient(ctx).token(env.API_USERNAME, env.API_PASSWORD);
      await ctx.dispose();
      await use(token);
    },
    { scope: 'worker' },
  ],
});

export { expect };
