# Design decisions and lessons

Each entry: the decision, why, and what would change it. Written while building, so the reasons are the real ones.

## 1. Fixtures over `new Page()` in tests

Specs import `test` from `@fixtures/test` and receive page objects, typed config, a logger, API clients and the
database. Fixtures are created lazily per test and torn down after it, so there is no shared mutable state between
parallel workers, and adding a page object is one line in the fixture file with no change to specs.

## 2. Log in once, reuse the session

The `setup` project runs `auth.setup.ts`, which logs in and writes `storageState` to `playwright/.auth/user.json`.
The three browser projects declare `dependencies: ['setup']` and start authenticated. Login itself is tested in its own
spec, which opts out with `test.use(noAuth)`. Result: one login per run instead of one per test, and the login suite is
the only place where a login regression can show up.

## 3. Readiness is a per-page decision

The first `BasePage.waitForReady()` was "wait until no `.oxd-loading-spinner` exists". The dashboard broke it: each
of its seven widgets loads lazily behind its own spinner, so the page-level rule blocked on the slowest chart.
`DashboardPage` now overrides readiness as "heading visible and seven widget names present". Rule: a base class may
offer a default readiness, but every page that knows better overrides it.

## 4. Wait for the round-trip, not the spinner

On the employee list, the spinner disappears before the table re-renders, so "spinner gone" was true while the table
was still empty and the header cells could not be read. `EmployeeListPage.search()` and `reset()` now wait for the
`GET /api/v2/pim/employees` response, then for rows or the empty state. This was confirmed with a small probe script
that logged responses and table state every three seconds before the fix was written.

## 5. Locate by meaning, not by position

Row actions in OrangeHRM are icon-only buttons; the first is edit, the second is delete. The first version used
`nth(0)` for delete and opened the employee instead. `DataTable.actionButton()` now matches the icon class
(`bi-trash`, `bi-pencil-fill`). Columns are addressed by header text for the same reason.

## 6. Know the API's validation before writing a "no results" test

An employee id longer than 10 characters is rejected by the OrangeHRM API with 422 and only shows a toast; the table
never shows "No Records Found". The reset test uses a well-formed id that does not exist. The text "No Records Found"
also appears in a transient toast, so the empty-state locator is scoped to the table's own `span`.

## 7. Every API response goes through a schema

`ApiClient.parse(response, schema, status)` checks the status and validates the body with zod. A shape change on the
server becomes a failing test with the exact path and message (`bookingdates.checkin: expected string`) instead of an
`undefined` three assertions later. Specs work with typed objects; `any` does not appear.

## 8. Assert the real behaviour of the system under test, including its quirks

restful-booker answers 201 to a successful DELETE, 200 with `{"reason":"Bad credentials"}` to a wrong password, and 500
to an incomplete body. The suite asserts these on purpose and documents them, because a test that encodes what the
server "should" do rather than what it does is a permanent red build.

## 9. Worker-scoped fixtures for expensive, immutable setup

The API token and the SQLite database are worker-scoped: fetched or opened once per worker and shared by its tests.
Test-scoped fixtures (page objects, `runTag`) stay per test. The split is "immutable and expensive → worker; mutable or
cheap → test".

## 10. SQLite without a native addon

Node 26 ships `node:sqlite`, so the database layer needs no `better-sqlite3` build step and works identically on a
laptop, in Docker and on a CI runner. Rows are parsed through zod the same way API bodies are. Migrations are
forward-only and recorded in `schema_migrations`.

## 11. Reconcile two independent paths to the same figure

The hybrid test does not check that the API returned what was sent. It records what was created in a ledger, reads the
API back through a different route (list filter, then per-id GET), and compares record by record and in aggregate
(count, sum, average nights). A second test plants a drift and proves the comparison catches it. That is the shape of
a reporting-database reconciliation in a real project.

## 12. Run history belongs in a database, not in logs

`SqliteReporter` writes every result with project, title, tags, status, duration, retry and git sha. `npm run history`
answers "which tests are slowest", "which have ever failed", "how did the last ten runs go" with SQL. The script runs on
Node's native TypeScript support, which has two constraints that shaped `src/db/Database.ts`: imports need explicit
`.ts` extensions and TypeScript parameter properties are not allowed.

## 13. CI reporters differ from local reporters

`CI=true` switches the config to the blob reporter plus GitHub annotations; the report job merges the blobs from the API
job and the three UI shards into one HTML + JUnit report. Locally, list + HTML + JUnit. Retries (2) exist only in CI so a
flaky test fails loudly on a developer machine. The first pipeline run failed on `prettier --check .` because the local
pre-push check had only covered `src` and `tests`; the quality gate now runs exactly the same three npm scripts locally
and in CI.

## 14. Demo-server realities are handled explicitly

The OrangeHRM demo is shared and can take 20–40 s on login or a module switch under load. The framework uses
navigation-scale timeouts on those specific waits, 3 local workers, and a 90 s test timeout, rather than global sleeps.
Test data carries a `PW` prefix so anything left behind on the shared server is recognisable.
