# playwright-ts-framework — Blueprint (v1, 2026-12-22)

> This is the plan the framework was built from, kept as written. All seven milestones are delivered; where the
> build diverged from the plan, the "As built" notes below say how. The decisions and lessons that came out of
> building it are in [decisions.md](decisions.md).

Repo: `github.com/manojmadd/playwright-ts-framework` (personal account only; nothing from any employer).
Goal: a framework that backs every Playwright claim on the resume and that Manoj can explain layer by layer in an interview.

Resume claims it must prove
- Playwright + TypeScript, Page Object Model, 45+ E2E scripts
- 3 browser engines (Chromium, Firefox, WebKit), auto-waiting, dynamic locators, Trace Viewer, flakiness control
- API + SQL validation alongside UI
- CI/CD: Azure DevOps pipeline + GitHub Actions
- Smoke / regression suites, tagging, reports

---------------------------------------------------------------------
## 1. Targets (all public demo systems)
| Layer | Target | Why |
|---|---|---|
| UI | OrangeHRM open demo: https://opensource-demo.orangehrmlive.com (Admin / admin123, public creds) | Real business flows (login, PIM employee CRUD, search, leave), stable, Manoj already knows it (PlayWrightOrangeHRMLogin repo) |
| API | restful-booker: https://restful-booker.herokuapp.com (auth token, booking CRUD) | Public, documented, has auth + CRUD + negative cases |
| DB | SQLite file in repo via Node's built-in `node:sqlite` (Node 26) | Shows the "UI/API result reconciled against SQL" pattern with zero installs and no external DB |

---------------------------------------------------------------------
## 2. Folder structure
```
playwright-ts-framework/
├─ .github/workflows/
│  ├─ ci.yml                 # PR + push: lint, typecheck, sharded tests, report artifact
│  └─ nightly.yml            # cron: full regression, 3 browsers, publish HTML report to GitHub Pages
├─ azure-pipelines.yml       # same pipeline expressed for Azure DevOps (YAML only, no org needed)
├─ Dockerfile                # mcr.microsoft.com/playwright image, runs the suite anywhere
├─ playwright.config.ts      # projects: chromium / firefox / webkit / api / setup; retries, trace, reporters
├─ tsconfig.json             # strict, path aliases (@pages, @fixtures, @api, @utils, @data)
├─ package.json              # scripts: test, test:smoke, test:regression, test:api, test:ui, report, lint, typecheck
├─ .env.example              # BASE_URL, API_URL, ENV, creds placeholders (real .env git-ignored)
├─ .eslintrc.cjs / .prettierrc
├─ src/
│  ├─ config/
│  │  ├─ env.ts              # typed env loader (zod) → one object the whole framework reads
│  │  └─ environments.ts     # dev / qa / prod URL maps
│  ├─ fixtures/
│  │  ├─ test.ts             # test.extend(): pages, apiClient, db, testData, logger (the ONE import for all specs)
│  │  └─ auth.setup.ts       # logs in once, saves storageState → every UI test starts logged in
│  ├─ pages/
│  │  ├─ BasePage.ts         # goto, waitForReady, common toasts, header
│  │  ├─ LoginPage.ts
│  │  ├─ DashboardPage.ts
│  │  ├─ pim/
│  │  │  ├─ EmployeeListPage.ts
│  │  │  └─ AddEmployeePage.ts
│  │  └─ components/         # reusable widgets: SideNav, TopBar, DataTable, DatePicker
│  ├─ api/
│  │  ├─ ApiClient.ts        # wraps Playwright `request` with base URL, auth token, logging
│  │  ├─ clients/BookingClient.ts
│  │  └─ schemas/booking.schema.ts   # zod schemas → response contract validation
│  ├─ db/
│  │  ├─ seed.sql            # expected reference data
│  │  └─ db.ts               # node:sqlite helper: query(), expectRowCount(), reconcile()
│  ├─ data/
│  │  ├─ employees.json      # data-driven inputs
│  │  └─ factories.ts        # faker-based builders (employee(), booking())
│  └─ utils/
│     ├─ logger.ts           # tagged console + attaches to test report
│     ├─ dates.ts
│     └─ assertions.ts       # custom expect matchers (toHaveToast, toMatchSchema)
├─ tests/
│  ├─ ui/
│  │  ├─ login.spec.ts            @smoke
│  │  ├─ dashboard.spec.ts        @smoke
│  │  ├─ pim-employee-crud.spec.ts @regression
│  │  ├─ pim-search.spec.ts       @regression (data-driven)
│  │  └─ leave.spec.ts            @regression
│  ├─ api/
│  │  ├─ auth.spec.ts
│  │  ├─ booking-crud.spec.ts     (schema-validated)
│  │  └─ booking-negative.spec.ts
│  └─ e2e/
│     └─ employee-ui-api-db.spec.ts   # create in UI → verify via API/DB (the hybrid showcase)
├─ docs/
│  ├─ architecture.md        # diagram + "why each layer exists" (interview notes)
│  └─ screenshots/           # report + trace viewer images for README and portfolio
└─ README.md                 # badges, quick start, structure, how CI works, how to add a test
```

---------------------------------------------------------------------
## 3. Layer by layer — what and why (interview answers)
1. **playwright.config.ts** — `projects` = 3 browsers + `api` (no browser) + `setup` (auth). `retries: 2` in CI / 0 local,
   `trace: 'on-first-retry'`, `screenshot: 'only-on-failure'`, `video: 'retain-on-failure'`, `fullyParallel`, `workers` from CI.
   Reporters: `html` + `junit` (Azure DevOps / GitHub test tab) + `list`. *Why:* one file controls environment, evidence and speed.
2. **Typed env (zod)** — `.env` → validated object; wrong/missing var fails fast with a clear message. *Why:* no silent undefined URLs in CI.
3. **Fixtures (`test.extend`)** — specs import `test` from `@fixtures/test`, get `loginPage`, `pim`, `api`, `db`, `data` ready-made.
   *Why:* no `new Page()` in tests, no shared mutable state, parallel-safe; this is how Playwright wants DI done.
4. **storageState auth** — login once in `auth.setup.ts`, reuse cookies for every UI test. *Why:* ~40% faster suite, login tested once in its own spec.
5. **Page Objects + components** — pages expose business actions (`addEmployee(data)`), locators are `getByRole`/`getByLabel`
   first, `data-testid`/CSS last. *Why:* resilient to markup changes = less flakiness (resume: 40% flakiness reduction).
6. **API layer** — `ApiClient` over Playwright's `request` fixture; zod schemas assert the contract, not just status codes.
   *Why:* same runner, same report for UI and API; schema failures surface backend drift early.
7. **DB layer** — `node:sqlite` with seeded reference data; `reconcile()` compares UI/API numbers with SQL. *Why:* the
   "validated SQL for 100% computation accuracy" story, demonstrated without an external DB.
8. **Data** — JSON for data-driven loops, faker factories for unique records (parallel-safe). *Why:* no test collisions, readable inputs.
9. **Tags** — `@smoke` / `@regression` / `@api` via `test.describe(..., { tag })`; `--grep @smoke` in CI on every PR,
   full regression nightly. *Why:* fast feedback vs. full coverage.
10. **CI** — GitHub Actions: lint → typecheck → tests sharded 1/4..4/4 → merge reports → upload HTML + traces artifact;
    nightly publishes report to GitHub Pages (public link for portfolio). `azure-pipelines.yml` mirrors it (stages, matrix,
    PublishTestResults from junit.xml). Dockerfile runs the suite on the official Playwright image. *Why:* resume says both CI systems.
11. **Quality gates** — ESLint (playwright plugin) + Prettier + `tsc --noEmit`; optional Husky pre-commit. *Why:* framework code is production code.
12. **Docs** — README with badges, run matrix, architecture diagram, "add a new test in 3 steps"; `docs/architecture.md` = interview cheat sheet.

Test count target: ~30 (UI 16, API 10, hybrid 2-4), all green on 3 browsers.

**As built (2026-12-22):** UI 85 (= 28 specs × 3 browsers + setup), API 16, hybrid 2; all green locally and in CI.
Differences from the plan above: (1) readiness is per page, not a global spinner rule; (3) fixtures are split into
`test.ts` (UI), `api.ts` and `db.ts` (API + SQLite) instead of one file; (6) a `hybrid` project runs API + DB
without a browser; (7) the DB is a ledger the test writes to, reconciled against the API, rather than seeded reference
data; (10) CI shards by test (3 shards × 3 browsers) with blob reports merged into one, and GitHub Pages publishing was
not added; (11) no Husky, the three gates run in CI instead; (12) a SQLite run-history reporter and `npm run history`
were added beyond the plan.

---------------------------------------------------------------------
## 4. Build milestones (each ends with a push)
| M | Deliverable | Push message |
|---|---|---|
| 1 | Repo scaffold: package.json, tsconfig strict, config, env loader, lint/prettier, 1 smoke test green on 3 browsers | `chore: scaffold framework` |
| 2 | Fixtures + auth storageState + BasePage/LoginPage/Dashboard + login/dashboard specs | `feat(ui): fixtures, auth setup, login & dashboard` |
| 3 | PIM pages + employee CRUD + data-driven search + leave | `feat(ui): PIM employee flows` |
| 4 | API client + zod schemas + booking auth/CRUD/negative specs | `feat(api): restful-booker client and contract tests` |
| 5 | SQLite db layer + hybrid UI→API→DB spec | `feat(e2e): UI/API/DB reconciliation` |
| 6 | GitHub Actions (PR + nightly + Pages), azure-pipelines.yml, Dockerfile | `ci: GitHub Actions, Azure DevOps YAML, Docker` |
| 7 | README, docs/architecture.md, decisions.md, LICENSE, badges; portfolio `FRAMEWORK_REPO` filled | `docs: README, architecture, badges` |

---------------------------------------------------------------------
## 5. Environment facts & decisions (confirm before go-ahead)
- **Where the repo lives:** Desktop and "AutomationHandson" are inside `OneDrive - Catalis` (work-synced). Proposal:
  `C:\Users\ManojMaddheshiya\Projects\playwright-ts-framework` (local, not synced to work OneDrive).
- **No Java / no Docker on this laptop:** Allure is out (needs Java); Playwright HTML + JUnit reporters instead.
  Dockerfile is committed but only exercised in CI. No new global tools will be installed; everything is local `npm` deps.
- **Git identity:** none set globally. Set **per-repo**: `Manoj Maddheshiya <manojmaddheshiya83@gmail.com>` (personal).
- **Push method:** repo created on github.com/manojmadd through the personal Chrome ("Browser 1"); first `git push` will
  trigger Git Credential Manager's browser sign-in, which Manoj completes himself (no token typed by Claude).
- **Old scaffold** in OneDrive AutomationHandson stays untouched; the new repo starts clean.
- **Node 26 / npm 11** available; PowerShell execution policy is Restricted → use `npx.cmd` / `npm.cmd` in PowerShell, or Git Bash.

All milestones delivered. See the commit history for the push per milestone.
