import { test, expect } from '@fixtures/api';

test.describe('restful-booker · health & auth', () => {
  test('ping answers 201 Created', { tag: '@smoke' }, async ({ request }) => {
    const res = await request.get('/ping');
    expect(res.status()).toBe(201);
    expect(await res.text()).toBe('Created');
  });

  test('valid credentials return a token', { tag: '@smoke' }, async ({ auth }) => {
    const token = await auth.token('admin', 'password123');
    expect(token).toMatch(/^[a-f0-9]{15}$/);
  });

  test('bad credentials are rejected with a reason (HTTP 200, documented quirk)', async ({ auth }) => {
    await auth.expectBadCredentials('admin', 'wrong-password');
  });
});
