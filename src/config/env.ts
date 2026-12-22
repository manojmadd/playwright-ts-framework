import 'dotenv/config';
import { z } from 'zod';
import { environments, type EnvName } from './environments';

/**
 * Typed, validated environment.
 *
 * Why: a missing or misspelled variable should fail the run immediately with a
 * readable message, not surface later as `page.goto(undefined)` in CI.
 * Every other file imports `env` from here instead of touching process.env.
 */
const schema = z.object({
  ENV: z.enum(['dev', 'qa', 'prod']).default('qa'),
  BASE_URL: z.string().url().optional(),
  API_URL: z.string().url().optional(),
  APP_USERNAME: z.string().min(1).default('Admin'),
  APP_PASSWORD: z.string().min(1).default('admin123'),
  API_USERNAME: z.string().min(1).default('admin'),
  API_PASSWORD: z.string().min(1).default('password123'),
  CI: z
    .string()
    .optional()
    .transform((v) => v === 'true' || v === '1'),
  HEADLESS: z
    .string()
    .optional()
    .transform((v) => v !== 'false'),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
  throw new Error(`Invalid environment configuration:\n${issues}\nSee .env.example`);
}

const name: EnvName = parsed.data.ENV;
const defaults = environments[name];

export const env = {
  ...parsed.data,
  NAME: name,
  // explicit .env value wins, otherwise the per-environment default
  BASE_URL: parsed.data.BASE_URL ?? defaults.baseUrl,
  API_URL: parsed.data.API_URL ?? defaults.apiUrl,
} as const;

export type Env = typeof env;
