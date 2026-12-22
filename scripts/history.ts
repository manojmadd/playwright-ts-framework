import path from 'node:path';
import { z } from 'zod';
import { Database } from '../src/db/Database.ts';
import { migrate } from '../src/db/migrations.ts';

/**
 * Query the run-history database written by SqliteReporter.
 *   npm run history            → last 10 runs + slowest tests + flaky tests
 */
const db = new Database(path.resolve(process.cwd(), 'playwright/.data/history.sqlite'));
migrate(db);

const Run = z.object({
  run_id: z.string(),
  started_at: z.string(),
  status: z.string().nullable(),
  git_sha: z.string().nullable(),
  total: z.number(),
  passed: z.number(),
  failed: z.number(),
  flaky: z.number(),
  skipped: z.number(),
});
const runs = db.all(
  Run,
  `SELECT r.run_id, r.started_at, r.status, r.git_sha,
          COUNT(x.id) AS total,
          SUM(x.status = 'passed')  AS passed,
          SUM(x.status IN ('failed','timedOut')) AS failed,
          SUM(x.retry > 0 AND x.status = 'passed') AS flaky,
          SUM(x.status = 'skipped') AS skipped
     FROM runs r LEFT JOIN results x ON x.run_id = r.run_id
    GROUP BY r.run_id ORDER BY r.started_at DESC LIMIT 10`,
);
console.log('\nLast runs');
console.table(runs.map((r) => ({ ...r, run_id: r.run_id.slice(0, 19) })));

const Slow = z.object({ project: z.string(), title: z.string(), avg_ms: z.number(), runs: z.number() });
console.log('Slowest tests (avg over history)');
console.table(
  db.all(
    Slow,
    `SELECT project, title, ROUND(AVG(duration_ms)) AS avg_ms, COUNT(*) AS runs
       FROM results WHERE status = 'passed'
      GROUP BY project, file, title ORDER BY avg_ms DESC LIMIT 8`,
  ),
);

const Flaky = z.object({ project: z.string(), title: z.string(), failures: z.number(), runs: z.number() });
console.log('Tests that have ever failed');
console.table(
  db.all(
    Flaky,
    `SELECT project, title,
            SUM(status IN ('failed','timedOut')) AS failures, COUNT(*) AS runs
       FROM results GROUP BY project, file, title HAVING failures > 0
      ORDER BY failures DESC LIMIT 10`,
  ),
);
db.close();
