import path from 'node:path';
import { test as apiTest, expect } from './api';
import { Database } from '@db/Database';
import { migrate } from '@db/migrations';
import { BookingLedger } from '@db/BookingLedger';

/**
 * Hybrid fixtures = API fixtures + a SQLite database.
 * One database file per worker (parallel-safe, no cross-worker locking), migrated
 * on open; `runTag` isolates each test's rows inside that file.
 */
type DbWorkerFixtures = {
  db: Database;
};

type DbFixtures = {
  ledger: BookingLedger;
  /** Unique per test; every ledger row written by the test carries it. */
  runTag: string;
};

export const test = apiTest.extend<DbFixtures, DbWorkerFixtures>({
  db: [
    // eslint-disable-next-line no-empty-pattern
    async ({}, use, workerInfo) => {
      const file = path.resolve(process.cwd(), `playwright/.data/hybrid-w${workerInfo.workerIndex}.sqlite`);
      const db = new Database(file);
      migrate(db);
      await use(db);
      db.close();
    },
    { scope: 'worker' },
  ],

  ledger: async ({ db }, use) => use(new BookingLedger(db)),

  // eslint-disable-next-line no-empty-pattern
  runTag: async ({}, use, testInfo) => use(`${testInfo.project.name}-${testInfo.testId}-${Date.now()}`),
});

export { expect };
