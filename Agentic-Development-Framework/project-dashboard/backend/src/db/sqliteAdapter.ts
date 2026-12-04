import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync, SQLInputValue } from 'node:sqlite';
import { DbAdapter } from './adapter.js';

export class SqliteAdapter implements DbAdapter {
  readonly provider = 'sqlite' as const;
  private db: DatabaseSync;

  constructor(dbPath: string) {
    if (dbPath !== ':memory:') {
      const dir = path.dirname(dbPath);
      fs.mkdirSync(dir, { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    this.db.exec('PRAGMA journal_mode = WAL');
    this.db.exec('PRAGMA foreign_keys = ON');
  }

  async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    const stmt = this.db.prepare(sql);
    return stmt.all(...(params as SQLInputValue[])) as T[];
  }

  async execute(sql: string, params: unknown[] = []): Promise<void> {
    const stmt = this.db.prepare(sql);
    stmt.run(...(params as SQLInputValue[]));
  }

  async execScript(sql: string): Promise<void> {
    this.db.exec(sql);
  }

  async ping(): Promise<{ ok: boolean; latencyMs: number }> {
    const start = performance.now();
    this.db.prepare('SELECT 1').get();
    return { ok: true, latencyMs: Math.round(performance.now() - start) };
  }

  async close(): Promise<void> {
    this.db.close();
  }
}
