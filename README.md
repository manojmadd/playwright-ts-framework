# playwright-ts-framework

Playwright + TypeScript test automation framework covering UI (OrangeHRM open demo), API (restful-booker)
and SQL reconciliation, with GitHub Actions and Azure DevOps pipelines.

> Status: M2 — fixtures, one-time auth (storageState), page objects, login + dashboard suites green on Chromium, Firefox and WebKit.
> See [docs/architecture.md](docs/architecture.md) for the full blueprint and milestones.

## Quick start

```bash
npm ci
npx playwright install
cp .env.example .env
npm run test:smoke            # @smoke on chromium + firefox + webkit
npm run report                # open the HTML report
```

## How a test is wired

```
tests/ui/*.spec.ts  →  import { test, expect } from '@fixtures/test'
                        ├─ loginPage / dashboardPage / sideNav / topBar   (src/pages, src/pages/components)
                        ├─ config  (typed env from src/config/env.ts)
                        └─ log     (per-test step log, attached to the HTML report)
project "setup" (src/fixtures/auth.setup.ts) logs in once → playwright/.auth/user.json
chromium / firefox / webkit depend on "setup" and start authenticated via storageState
```

Specs that must start logged out (the login suite) opt out with `test.use(noAuth)`.

## Scripts

| Script | What it runs |
|---|---|
| `npm test` | every project (3 browsers + api) |
| `npm run test:smoke` / `test:regression` | by tag |
| `npm run test:ui` / `test:api` | by project |
| `npm run test:headed` / `test:debug` | chromium, visible / inspector |
| `npm run lint` / `typecheck` / `format:check` | quality gates |

All targets are public demo systems; credentials in `.env.example` are the public demo defaults.

## Known environment behaviour

The OrangeHRM open demo is a shared server: login and module loads can take 20–40 s under parallel load, and each
dashboard widget loads lazily behind its own spinner. The framework handles this explicitly (navigation-scale waits
on server round-trips, per-page readiness instead of a global "no spinner" rule, 3 local workers) rather than with
sleeps or blanket retries.
