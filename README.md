# playwright-ts-framework

[![CI](https://github.com/manojmadd/playwright-ts-framework/actions/workflows/ci.yml/badge.svg)](https://github.com/manojmadd/playwright-ts-framework/actions/workflows/ci.yml)
![Playwright](https://img.shields.io/badge/Playwright-1.66-2EAD33?logo=playwright&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)
![Node](https://img.shields.io/badge/Node-20%2B-5FA04E?logo=node.js&logoColor=white)
![Tests](https://img.shields.io/badge/tests-103%20across%203%20browsers%20%2B%20API%20%2B%20DB-blue)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Playwright + TypeScript test automation framework: **UI** on three browser engines, **API** with zod contracts, and
**SQL reconciliation** through a SQLite ledger, all in one runner and one report, wired into **GitHub Actions** and
**Azure DevOps** pipelines.

Targets are public demo systems ([OrangeHRM open demo](https://opensource-demo.orangehrmlive.com) for UI,
[restful-booker](https://restful-booker.herokuapp.com) for API); nothing here comes from any employer.

> **Status: complete.** All seven milestones are built, pushed and verified green in CI.
> This is one of three frameworks that share the same design approach:
> **playwright-ts-framework** (this repo: UI + API + SQL in TypeScript) ·
> [selenium-java-hybrid-framework](https://github.com/manojmadd/selenium-java-hybrid-framework) (UI, Java) ·
> [rest-assured-api-framework](https://github.com/manojmadd/rest-assured-api-framework) (API, Java).

## Contents

1. [What it shows](#what-it-shows)
2. [Run it yourself](#run-it-yourself) (prerequisites, first run, picking tests, reports, CI, Docker, troubleshooting)
3. [Architecture](#architecture)
4. [Test suites](#test-suites)
5. [CI / CD](#ci--cd)
6. [Add a new UI test](#add-a-new-ui-test-in-three-steps)
7. [Design decisions](#design-decisions-and-lessons)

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

## Run it yourself

### 1. Prerequisites

| Tool | Version | Check |
| --- | --- | --- |
| Node.js | 20 or newer (built and tested on 26) | `node --version` |
| npm | ships with Node | `npm --version` |
| Git | any recent | `git --version` |
| Internet | the targets are public demo sites | |

No browser installation is needed: Playwright downloads its own Chromium, Firefox and WebKit builds in step 2.

### 2. First run (about five minutes)

```bash
git clone https://github.com/manojmadd/playwright-ts-framework.git
cd playwright-ts-framework
npm ci                        # exact versions from package-lock.json
npx playwright install        # browsers; on a fresh Linux box use: npm run browsers (adds OS deps)
cp .env.example .env          # public demo credentials, nothing secret
npm run test:smoke            # @smoke on chromium + firefox + webkit + api
npm run report                # opens playwright-report/index.html
```

You should see the `list` reporter print every test, then a green summary line with the number passed and no
failures. The first UI test of each browser takes longer: the `setup` project logs in once and saves the session.

**Windows (PowerShell):** use `copy .env.example .env`. If `npx` or `npm` is refused by the execution policy
("running scripts is disabled"), call `npx.cmd` and `npm.cmd` instead, or run the commands in Command Prompt.

### 3. Pick what to run

| Goal | Command |
| --- | --- |
| Everything (3 browsers + api + hybrid) | `npm test` |
| By tag | `npm run test:smoke` · `npm run test:regression` |
| By layer | `npm run test:ui` · `npm run test:api` · `npm run test:hybrid` |
| One browser | `npx playwright test --project=chromium` |
| One spec file | `npx playwright test tests/ui/login.spec.ts --project=chromium` |
| One test by title | `npx playwright test -g "find the employee"` |
| Watch the browser | `npm run test:headed` (visible) · `npm run test:debug` (inspector) · `npx playwright test --ui` |
| Fewer parallel workers | `npx playwright test --workers=1` (gentler on the shared demo server) |
| Another environment | `ENV=dev npm test` (PowerShell: `$env:ENV='dev'; npm test`); see `src/config/environments.ts` |
| Quality gates only | `npm run lint` · `npm run typecheck` · `npm run format:check` |

`-g` matches test titles, `--grep @smoke` matches tags, `--project` picks a project from `playwright.config.ts`
(`setup`, `chromium`, `firefox`, `webkit`, `api`, `hybrid`). Flags combine freely.

### 4. Read the results

| Output | Where |
| --- | --- |
| HTML report | `playwright-report/index.html` (`npm run report` opens it) |
| JUnit XML | `test-results/junit.xml` |
| Trace, screenshot, video of a failed test | `test-results/<test-folder>/`; open a trace with `npm run trace -- test-results/<test-folder>/trace.zip` |
| Run history (SQLite) | `playwright/.data/history.sqlite`; query it with `npm run history` (last runs, slowest tests, ever-failed tests) |
| Logged-in session | `playwright/.auth/user.json` (delete it to force a fresh login) |

### 5. Run it in CI or Docker

- **GitHub Actions**: fork the repo and every push to `main` runs `.github/workflows/ci.yml`. To run it by hand,
  open the **Actions** tab, choose **CI**, click **Run workflow** and optionally type a filter such as `@smoke`.
  The merged HTML report and the history database are attached to the run as artifacts.
- **Azure DevOps**: create a pipeline from the existing `azure-pipelines.yml`; it uses the official Playwright image
  and needs no agent setup.
- **Docker** (no Node on the machine required):

  ```bash
  docker build -t pw-framework .
  docker run --rm -v "$PWD/playwright-report:/app/playwright-report" pw-framework          # whole suite
  docker run --rm pw-framework npx playwright test --project=api                           # any other command
  ```

### 6. If something goes wrong

| Symptom | Cause and fix |
| --- | --- |
| `Executable doesn't exist at ...` | Browsers not downloaded: `npx playwright install` |
| `npx : File ... npx.ps1 cannot be loaded` | PowerShell execution policy: use `npx.cmd` / `npm.cmd` |
| Error at startup naming an env key (zod) | `.env` is missing or incomplete: compare it with `.env.example` |
| Login or first navigation times out | The shared OrangeHRM demo is slow under load; the config already allows 60 s navigation and 90 s per test. Rerun, or use `--workers=1` |
| `api` tests fail with 5xx | restful-booker is a public demo that restarts now and then; run `npm run test:api` again |
| Dashboard test cannot find a widget | The demo was mid-reset; rerun (CI retries twice for this reason) |
| `npm run format:check` fails | Run `npm run format` and commit |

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

## Add a new UI test in three steps

1. **Page object** in `src/pages/<module>/`: extend `BasePage`, set `path`, expose locators and business actions,
   override `waitForReady()` if the page has its own readiness signal.
2. **Register it** as a fixture in `src/fixtures/test.ts` (one line in `Pages` and one in `test.extend`).
3. **Spec** in `tests/ui/`: `import { test, expect } from '@fixtures/test'`, tag it `@smoke` or `@regression`.

## Design decisions and lessons

Short write-ups of the choices that were made and what the demo systems taught the suites, in
[docs/decisions.md](docs/decisions.md). The original blueprint with the layer-by-layer rationale and as-built notes is
in [docs/architecture.md](docs/architecture.md).

## Related repositories

| Repository | Stack | Scope |
| --- | --- | --- |
| **playwright-ts-framework** (this one) | Playwright, TypeScript, zod, node:sqlite | UI on 3 engines + API + SQL reconciliation |
| [selenium-java-hybrid-framework](https://github.com/manojmadd/selenium-java-hybrid-framework) | Java 21, Selenium 4, TestNG, Cucumber | Web UI, CAPTCHA/OTP policy, payment matrix, Grid |
| [rest-assured-api-framework](https://github.com/manojmadd/rest-assured-api-framework) | Java 21, REST Assured 7, TestNG, Cucumber, Karate, WireMock | REST API, contract tests, mocked gateway |

## License

[MIT](LICENSE)
