import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import type { z } from 'zod';

/**
 * Small typed wrapper over Node's built-in SQLite (node:sqlite, no native addon).
 *
 * Rows come back as `unknown` and are parsed through a zod schema, so a column
 * rename or type drift in the database is reported as a contract failure at the
 * query, not as `undefined` three assertions later.
 */
export class Database {
  private readonly db: DatabaseSync;
  readonly file: string;

  // no TS parameter properties here: this file also runs under Node's native type-stripping (scripts/history.ts)
  constructor(file: string) {
    this.file = file;
    if (file !== ':memory:') mkdirSync(path.dirname(file), { recursive: true });
    this.db = new DatabaseSync(file);
    this.db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  }

  exec(sql: string): void {
    this.db.exec(sql);
  }

  run(sql: string, ...params: SQLInputValue[]): { changes: number; lastInsertRowid: number } {
    const r = this.db.prepare(sql).run(...params);
    return { changes: Number(r.changes), lastInsertRowid: Number(r.lastInsertRowid) };
  }

  get<T extends z.ZodTypeAny>(schema: T, sql: string, ...params: SQLInputValue[]): z.infer<T> | undefined {
    const row = this.db.prepare(sql).get(...params);
    return row === undefined ? undefined : this.parse(schema, row, sql);
  }

  one<T extends z.ZodTypeAny>(schema: T, sql: string, ...params: SQLInputValue[]): z.infer<T> {
    const row = this.get(schema, sql, ...params);
    if (row === undefined) throw new Error(`Expected one row, got none: ${sql}`);
    return row;
  }

  all<T extends z.ZodTypeAny>(schema: T, sql: string, ...params: SQLInputValue[]): z.infer<T>[] {
    return this.db
      .prepare(sql)
      .all(...params)
      .map((row) => this.parse(schema, row, sql));
  }

  transaction<R>(fn: () => R): R {
    this.db.exec('BEGIN');
    try {
      const result = fn();
      this.db.exec('COMMIT');
      return result;
    } catch (e) {
      this.db.exec('ROLLBACK');
      throw e;
    }
  }

  close(): void {
    this.db.close();
  }

  private parse<T extends z.ZodTypeAny>(schema: T, row: unknown, sql: string): z.infer<T> {
    const result = schema.safeParse(row);
    if (!result.success) {
      const issues = result.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n');
      throw new Error(
        `Row does not match schema for query:\n  ${sql}\n${issues}\nRow: ${JSON.stringify(row)}`,
      );
    }
    return result.data as z.infer<T>;
  }
}
