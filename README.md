# playwright-ts-framework

[![CI](https://github.com/manojmadd/playwright-ts-framework/actions/workflows/ci.yml/badge.svg)](https://github.com/manojmadd/playwright-ts-framework/actions/workflows/ci.yml)

Playwright + TypeScript test automation framework covering UI (OrangeHRM open demo), API (restful-booker)
and SQL reconciliation, with GitHub Actions and Azure DevOps pipelines.

> Status: M6 — UI (85 tests, 3 browsers), API (16), hybrid API ↔ SQLite (2); GitHub Actions pipeline with sharded UI matrix and merged report, Azure DevOps YAML, Dockerfile.
> See [docs/architecture.md](docs/architecture.md) for the full blueprint and milestones.

## Quick start

```bash
npm ci
npx playwright install
cp .env.example .env
npm run test:smoke            # @smoke on chromium + firefox + webkit
npm run report                # open the HTML report
npm run test:api              # restful-booker API suites
npm run test:hybrid           # API ↔ SQLite reconciliation
npm run history               # run history, slowest tests, ever-failed tests (SQL over the reporter DB)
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

### API suites (`npm run test:api`)

| Spec | Covers |
|---|---|
| `health.spec.ts` | ping, token issue, bad credentials |
| `booking-crud.spec.ts` | create → get → list filter → put → patch → delete, each test self-cleaning |
| `booking-negative.spec.ts` | 404, 403 without/with forged token, 405 double delete, 500 on incomplete body |
| `booking-contract.spec.ts` | live sample of bookings validated against the zod schema |

```
tests/api/*.spec.ts  →  import { test, expect } from '@fixtures/api'
                         ├─ auth / bookings   typed clients (src/api/clients) over Playwright's APIRequestContext
                         └─ token             worker-scoped: one login per worker
ApiClient.parse(response, schema, status)  →  status check + zod validation → typed object, or a precise contract error
```

### Hybrid suite (`npm run test:hybrid`)

`tests/hybrid/booking-reconciliation.spec.ts` creates bookings on the API, records each in a SQLite **ledger**
(`src/db/BookingLedger.ts`), reads the API back independently and reconciles both sides **record by record** and
**in aggregate** (`COUNT`, `SUM(totalprice)`, deposits paid, `AVG` nights via `julianday`). A second test plants a
drifted ledger value and proves the comparison catches it.

```
src/db/Database.ts     typed wrapper over node:sqlite (built into Node, no native addon): get/one/all parse rows with zod
src/db/migrations.ts   forward-only migrations recorded in schema_migrations
src/fixtures/db.ts     one database file per worker (playwright/.data/hybrid-w<N>.sqlite), runTag isolates each test's rows
```

### Run history (`npm run history`)

`src/reporters/SqliteReporter.ts` is a custom Playwright reporter that writes every result (project, file, title, tags,
status, duration, retry, error, git sha) to `playwright/.data/history.sqlite` through the same Database layer.
`scripts/history.ts` then answers with SQL: last runs with pass/fail/flaky counts, slowest tests by average
duration, and tests that have ever failed. It runs on Node's native TypeScript support, no extra tooling.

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

## CI / CD

```
GitHub Actions (.github/workflows/ci.yml)        Azure DevOps (azure-pipelines.yml)
quality  lint · typecheck · format               Quality stage
api      api + hybrid projects (no browser)      Test stage: api job
ui ×3    3 shards × chromium/firefox/webkit,     Test stage: matrix by browser in the
         browsers cached by Playwright version     mcr.microsoft.com/playwright image
report   blobs → merged HTML + JUnit, check run  Report stage: PublishTestResults + artifact
```

- `CI=true` switches the config to the **blob** reporter (one per job/shard) plus the GitHub annotations reporter;
  the report job merges every blob into a single HTML + JUnit report, so a sharded run still reads as one.
- Retries (2) and a fixed worker count apply only in CI; locally a flaky test fails loudly.
- Triggers: push and PR to `main`, nightly at 08:00 IST, and manual dispatch with an optional `--grep` (e.g. `@smoke`).
- The run-history SQLite database is uploaded as an artifact from every UI shard.
- **Docker**: `docker build -t pw-framework .` then `docker run --rm -v "$PWD/playwright-report:/app/playwright-report" pw-framework`
  runs the whole suite in the official Playwright image; append any `npx playwright test …` command to run a subset.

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

restful-booker quirks the API suite asserts on purpose (they are the public demo's documented behaviour):
`DELETE` answers **201 Created**, a wrong password answers **200** with `{"reason":"Bad credentials"}`,
an incomplete body answers **500**, and the token travels as a `Cookie: token=…` header.
