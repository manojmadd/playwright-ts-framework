import type { FullConfig, FullResult, Reporter, TestCase, TestResult } from '@playwright/test/reporter';
import { execSync } from 'node:child_process';
import path from 'node:path';
import { Database } from '../db/Database';
import { migrate } from '../db/migrations';

/**
 * Custom reporter: persists every test result into SQLite so run history,
 * flakiness and duration trends can be queried with SQL (see scripts/history.ts).
 * Uses the same Database wrapper and migrations as the tests.
 */
export default class SqliteReporter implements Reporter {
  private db!: Database;
  private readonly runId = `${new Date().toISOString().replace(/[:.]/g, '-')}-${process.pid}`;
  private readonly file: string;

  constructor(options: { file?: string } = {}) {
    this.file = path.resolve(process.cwd(), options.file ?? 'playwright/.data/history.sqlite');
  }

  onBegin(_config: FullConfig): void {
    this.db = new Database(this.file);
    migrate(this.db);
    this.db.run(
      'INSERT INTO runs (run_id, started_at, ci, git_sha) VALUES (?, ?, ?, ?)',
      this.runId,
      new Date().toISOString(),
      process.env.CI ? 1 : 0,
      gitSha(),
    );
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    this.db.run(
      `INSERT INTO results (run_id, project, file, title, tags, status, expected, duration_ms, retry, error)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      this.runId,
      test.parent.project()?.name ?? '',
      path.relative(process.cwd(), test.location.file).replaceAll('\\', '/'),
      test.titlePath().slice(3).join(' › '),
      test.tags.join(' '),
      result.status,
      test.expectedStatus,
      result.duration,
      result.retry,
      result.error?.message?.slice(0, 2000) ?? null,
    );
  }

  onEnd(result: FullResult): void {
    this.db.run(
      'UPDATE runs SET finished_at = ?, status = ? WHERE run_id = ?',
      new Date().toISOString(),
      result.status,
      this.runId,
    );
    this.db.close();
  }

  printsToStdio(): boolean {
    return false;
  }
}

function gitSha(): string | null {
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    return null;
  }
}
