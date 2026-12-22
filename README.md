# playwright-ts-framework

[![CI](https://github.com/manojmadd/playwright-ts-framework/actions/workflows/ci.yml/badge.svg)](https://github.com/manojmadd/playwright-ts-framework/actions/workflows/ci.yml)
![Playwright](https://img.shields.io/badge/Playwright-1.66-2EAD33?logo=playwright&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)
![Node](https://img.shields.io/badge/Node-26-5FA04E?logo=node.js&logoColor=white)
![Tests](https://img.shields.io/badge/tests-103%20across%203%20browsers%20%2B%20API%20%2B%20DB-blue)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Playwright + TypeScript test automation framework: **UI** on three browser engines, **API** with zod contracts, and
**SQL reconciliation** through a SQLite ledger, all in one runner and one report, wired into **GitHub Actions** and
**Azure DevOps** pipelines.

Targets are public demo systems ([OrangeHRM open demo](https://opensource-demo.orangehrmlive.com) for UI,
[restful-booker](https://restful-booker.herokuapp.com) for API); nothing here comes from any employer.

## What it shows

| Area | How it is done here |
| --- | --- |
| Page Object Model | Pages expose business actions; `DataTable` and `Form` components wrap OrangeHRM's custom controls |
| Fixtures / DI | `test.extend` gives every spec its pages, typed config, logger, API clients and database; no `new` in tests |
| Auth once | `setup` project logs in and saves `storageState`; browser projects depend on it |
| 3 browser engines | Chromium, Firefox, WebKit projects share one config; CI runs them in 3 shards |
| Data-driven | JSON-driven filter tests; faker factories for unique, parallel-safe records with a `PW` prefix |
| API testing | Typed clients over Playwright's `request`; every response parsed through a zod schema |
| SQL validation | `node:sqlite` ledger reconciled record-by-record and in aggregate against the API |
| Flakiness control | Readiness per page, waits on real server round-trips, retries only in CI, trace on first retry |
| Tags | `@smoke` on every push, `@regression` nightly |
| Reporting | HTML + JUnit, GitHub check-run summary, and a custom SQLite reporter with `npm run history` trend queries |
| CI/CD | GitHub Actions (quality gate, sharded matrix, merged report), Azure DevOps YAML, Dockerfile |
| Quality gates | ESLint (playwright plugin), Prettier, `tsc --noEmit` strict, all enforced in CI |

## Quick start

```bash
npm ci
npx playwright install
cp .env.example .env            # public demo defaults, nothing secret
npm run test:smoke              # @smoke on chromium + firefox + webkit + api
npm run report                  # open the HTML report
```

| Script                                         | What it runs                                      |
| ---------------------------------------------- | ------------------------------------------------- |
| `npm test`                                     | everything: 3 browsers + api + hybrid             |
| `npm run test:smoke` / `test:regression`       | by tag                                            |
| `npm run test:ui` / `test:api` / `test:hybrid` | by project                                        |
| `npm run test:headed` / `test:debug`           | chromium, visible / inspector                     |
| `npm run history`                              | last runs, slowest tests, ever-failed tests (SQL) |
| `npm run lint` / `typecheck` / `format:check`  | quality gates (same commands CI runs)             |

## Architecture

```
playwright.config.ts          projects: setup → chromium / firefox / webkit · api · hybrid; reporters switch on CI
src/
  config/     env.ts (zod-validated .env), environments.ts (dev/qa/prod), paths.ts
  fixtures/   test.ts (UI), api.ts (API), db.ts (API + SQLite), auth.setup.ts (login once → storageState)
  pages/      BasePage, LoginPage, DashboardPage, pim/*, leave/*, components/{SideNav,TopBar,DataTable,Form}
  api/        ApiClient.parse(response, schema, status) · clients/{Auth,Booking} · schemas/booking.ts (zod)
  db/         Database.ts (node:sqlite, zod-parsed rows) · migrations.ts · BookingLedger.ts
  data/       factories.ts, bookingFactory.ts (faker) · pim-search.json
  reporters/  SqliteReporter.ts (run history)
  utils/      logger.ts (steps attached to the report)
tests/
  ui/         login · dashboard · pim-employee-crud · pim-search · leave          (28 specs × 3 browsers)
  api/        health · booking-crud · booking-negative · booking-contract         (16)
  hybrid/     booking-reconciliation                                               (2)
scripts/history.ts            SQL over the reporter database
.github/workflows/ci.yml · azure-pipelines.yml · Dockerfile
```

### How a UI test is wired

```ts
import { test, expect } from '@fixtures/test';

test('find the employee by id', async ({ employeeList }) => {
  await employeeList.goto(); // starts authenticated (storageState from the setup project)
  await employeeList.searchById('PW12345678'); // waits for GET /api/v2/pim/employees, then for the table
  expect(await employeeList.table.cell(employeeList.table.rows.first(), 'Id')).toBe('PW12345678');
});
```

Specs that must start logged out (the login suite) opt out with `test.use(noAuth)`.

### How an API test is wired

```ts
import { test, expect } from '@fixtures/api';

test('create echoes the booking', async ({ bookings, token }) => {
  const data = booking(); // faker factory
  const created = await bookings.create(data); // status 200 + zod CreatedBookingSchema, or a precise contract error
  expect(created.booking).toEqual(data);
  await bookings.delete(created.bookingid, token); // token is a worker-scoped fixture
});
```

### Hybrid: API ↔ SQL reconciliation

`tests/hybrid/booking-reconciliation.spec.ts` creates bookings on the API, records each in a SQLite ledger, reads the
API back independently and reconciles both sides **record by record** and **in aggregate** (`COUNT`, `SUM(totalprice)`,
deposits paid, `AVG` nights via `julianday`). A second test plants a drifted ledger value and proves the comparison
catches it. One database file per worker, a `runTag` per test, so the suite is parallel-safe.

## Test suites

| Spec                            | Covers                                                                      | Pattern                                |
| ------------------------------- | --------------------------------------------------------------------------- | -------------------------------------- |
| `ui/login`                      | form, valid/invalid credentials, required fields, logout                    | page object, `noAuth`                  |
| `ui/dashboard`                  | saved session, 7 widgets, quick launch, side nav, menu search               | storageState, components               |
| `ui/pim-employee-crud`          | create → find → update → delete one employee                                | `serial` mode, faker, unique `PW…` ids |
| `ui/pim-search`                 | employment-status and include filters, reset                                | data-driven from JSON                  |
| `ui/leave`                      | default status chip, date validation, assign-leave validation, autocomplete | `Form` helper for custom controls      |
| `api/health`                    | ping, token issue, bad credentials                                          | typed client                           |
| `api/booking-crud`              | create → get → list filter → put → patch → delete, each test self-cleaning  | zod contracts, worker-scoped token     |
| `api/booking-negative`          | 404, 403 without/with forged token, 405 double delete, 500 on bad body      | raw responses                          |
| `api/booking-contract`          | live sample of bookings validated against the schema                        | contract testing                       |
| `hybrid/booking-reconciliation` | ledger vs API, record-level + aggregate, drift detection                    | `node:sqlite`, SQL aggregates          |

## CI / CD

```
GitHub Actions (.github/workflows/ci.yml)        Azure DevOps (azure-pipelines.yml)
quality  lint · typecheck · format               Quality stage
api      api + hybrid projects (no browser)      Test stage: api job
ui ×3    3 shards × chromium/firefox/webkit,     Test stage: matrix by browser in the
         browsers cached by Playwright version     mcr.microsoft.com/playwright image
report   blobs → merged HTML + JUnit, check run  Report stage: PublishTestResults + artifact
```

- `CI=true` switches the config to the **blob** reporter (one per job/shard) plus GitHub annotations; the report job
  merges every blob into one HTML + JUnit report, so a sharded run still reads as one. A full run takes about 6½ minutes.
- Retries (2) and a fixed worker count apply only in CI; locally a flaky test fails loudly.
- Triggers: push and PR to `main`, nightly at 08:00 IST, manual dispatch with an optional `--grep` (e.g. `@smoke`).
- The run-history SQLite database is uploaded as an artifact from every UI shard.
- **Docker**: `docker build -t pw-framework .` then
  `docker run --rm -v "$PWD/playwright-report:/app/playwright-report" pw-framework` runs the suite in the official
  Playwright image; append any `npx playwright test …` command to run a subset.

## Add a new UI test in three steps

1. **Page object** in `src/pages/<module>/`: extend `BasePage`, set `path`, expose locators and business actions,
   override `waitForReady()` if the page has its own readiness signal.
2. **Register it** as a fixture in `src/fixtures/test.ts` (one line in `Pages` and one in `test.extend`).
3. **Spec** in `tests/ui/`: `import { test, expect } from '@fixtures/test'`, tag it `@smoke` or `@regression`.

## Design decisions and lessons

Short write-ups of the choices that were made and what the demo systems taught the suites, in
[docs/decisions.md](docs/decisions.md). The original blueprint with the layer-by-layer rationale and as-built notes is
in [docs/architecture.md](docs/architecture.md).

## License

[MIT](LICENSE)
