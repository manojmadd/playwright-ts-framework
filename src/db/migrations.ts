import { z } from 'zod';
import type { Database } from './Database.ts';

const IdRow = z.object({ id: z.number() });

/**
 * Forward-only migrations, applied in order and recorded in `schema_migrations`.
 * Kept in code (not .sql files) so they ship with the TypeScript build and are
 * type-checked alongside the queries that depend on them.
 */
const MIGRATIONS: ReadonlyArray<{ id: number; name: string; sql: string }> = [
  {
    id: 1,
    name: 'booking_ledger',
    sql: `
      CREATE TABLE IF NOT EXISTS booking_ledger (
        booking_id     INTEGER PRIMARY KEY,
        run_tag        TEXT    NOT NULL,
        firstname      TEXT    NOT NULL,
        lastname       TEXT    NOT NULL,
        totalprice     INTEGER NOT NULL CHECK (totalprice >= 0),
        depositpaid    INTEGER NOT NULL CHECK (depositpaid IN (0, 1)),
        checkin        TEXT    NOT NULL,
        checkout       TEXT    NOT NULL,
        additionalneeds TEXT,
        created_at     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        deleted_at     TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_booking_ledger_run_tag ON booking_ledger (run_tag);
    `,
  },
  {
    id: 2,
    name: 'run_history',
    sql: `
      CREATE TABLE IF NOT EXISTS runs (
        run_id      TEXT PRIMARY KEY,
        started_at  TEXT NOT NULL,
        finished_at TEXT,
        status      TEXT,
        ci          INTEGER NOT NULL DEFAULT 0,
        git_sha     TEXT
      );
      CREATE TABLE IF NOT EXISTS results (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        run_id      TEXT NOT NULL REFERENCES runs(run_id) ON DELETE CASCADE,
        project     TEXT NOT NULL,
        file        TEXT NOT NULL,
        title       TEXT NOT NULL,
        tags        TEXT NOT NULL DEFAULT '',
        status      TEXT NOT NULL,
        expected    TEXT NOT NULL,
        duration_ms INTEGER NOT NULL,
        retry       INTEGER NOT NULL DEFAULT 0,
        error       TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_results_title ON results (file, title, project);
    `,
  },
];

export function migrate(db: Database): number {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    id INTEGER PRIMARY KEY, name TEXT NOT NULL,
    applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`);
  let applied = 0;
  for (const m of MIGRATIONS) {
    if (db.get(IdRow, 'SELECT id FROM schema_migrations WHERE id = ?', m.id)) continue;
    db.transaction(() => {
      db.exec(m.sql);
      db.run('INSERT INTO schema_migrations (id, name) VALUES (?, ?)', m.id, m.name);
    });
    applied++;
  }
  return applied;
}
