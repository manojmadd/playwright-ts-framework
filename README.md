# playwright-ts-framework

Playwright + TypeScript test automation framework covering UI (OrangeHRM open demo), API (restful-booker)
and SQL reconciliation, with GitHub Actions and Azure DevOps pipelines.

> Status: M3 — PIM employee CRUD (serial life cycle), data-driven search filters, Leave validation; 85 tests green on Chromium, Firefox and WebKit.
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

## Test suites

| Spec | Covers | Pattern shown |
|---|---|---|
| `login.spec.ts` | form, valid/invalid credentials, required fields, logout | page object + `noAuth` |
| `dashboard.spec.ts` | saved session, 7 widgets, quick launch, side nav, menu search | storageState, components |
| `pim-employee-crud.spec.ts` | create → find → update → delete one employee | `serial` mode, faker factory, unique `PW…` ids |
| `pim-search.spec.ts` | employment-status and include filters, reset | data-driven from `src/data/pim-search.json` |
| `leave.spec.ts` | default status chip, date validation, assign-leave validation, autocomplete | `Form` helper (custom selects, autocomplete) |

Shared building blocks: `DataTable` (columns by header text, row by content, icon-matched row actions, empty state) and
`Form` (fields by label, custom dropdowns, autocomplete, inline errors) in `src/pages/components`.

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

Two more things the suites had to learn about the demo:

- A search or reset is a real API round-trip (`GET /api/v2/pim/employees`). The list page waits for that response,
  because the spinner disappears before the table has re-rendered.
- An employee id longer than 10 characters is rejected by the API (422) and only shows a toast, so a "no results"
  test must use a well-formed id that does not exist.
