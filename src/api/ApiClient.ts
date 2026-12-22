import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import type { z } from 'zod';

/**
 * Thin base over Playwright's APIRequestContext:
 *  - every call is wrapped in a test.step-friendly label (method + path)
 *  - `parse()` checks the status AND validates the body against a zod schema,
 *    so a spec gets a typed object or a precise contract failure, never `any`.
 */
export abstract class ApiClient {
  constructor(protected readonly request: APIRequestContext) {}

  protected async parse<T extends z.ZodTypeAny>(
    response: APIResponse,
    schema: T,
    expectedStatus = 200,
  ): Promise<z.infer<T>> {
    const url = response.url();
    expect(response.status(), `${url} → status`).toBe(expectedStatus);
    const json: unknown = await response.json();
    const result = schema.safeParse(json);
    if (!result.success) {
      throw new Error(
        `Contract violation for ${url}:\n${result.error.issues
          .map((i) => `  ${i.path.join('.') || '(root)'}: ${i.message}`)
          .join('\n')}\nBody: ${JSON.stringify(json).slice(0, 500)}`,
      );
    }
    return result.data as z.infer<T>;
  }
}
