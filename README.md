# playwright-ts-framework

Playwright + TypeScript test automation framework covering UI (OrangeHRM open demo), API (restful-booker)
and SQL reconciliation, with GitHub Actions and Azure DevOps pipelines.

> Status: M1 scaffold. See [docs/architecture.md](docs/architecture.md) for the full blueprint and milestones.

## Quick start

```bash
npm ci
npx playwright install
cp .env.example .env
npm run test:smoke            # @smoke on chromium + firefox + webkit
npm run report                # open the HTML report
```

## Scripts

| Script | What it runs |
|---|---|
| `npm test` | every project (3 browsers + api) |
| `npm run test:smoke` / `test:regression` | by tag |
| `npm run test:ui` / `test:api` | by project |
| `npm run test:headed` / `test:debug` | chromium, visible / inspector |
| `npm run lint` / `typecheck` / `format:check` | quality gates |

All targets are public demo systems; credentials in `.env.example` are the public demo defaults.
