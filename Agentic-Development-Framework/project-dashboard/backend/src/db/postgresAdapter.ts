import { Pool } from 'pg';
import { DbAdapter } from './adapter.js';

function toPgPlaceholders(sql: string): string {
  let idx = 0;
  let inSingleQuote = false;
  let out = '';
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'" && sql[i - 1] !== '\\') {
      if (inSingleQuote && sql[i + 1] === "'") {
        out += "''";
        i++;
        continue;
      }
      inSingleQuote = !inSingleQuote;
      out += ch;
    } else if (ch === '?' && !inSingleQuote) {
      out += `$${++idx}`;
    } else {
      out += ch;
    }
  }
  return out;
}

export class PostgresAdapter implements DbAdapter {
  readonly provider = 'postgres' as const;
  private pool: Pool;

  constructor(connectionString: string) {
    this.pool = new Pool({ connectionString });
  }

  async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    const res = await this.pool.query(toPgPlaceholders(sql), params);
    return res.rows as T[];
  }

  async execute(sql: string, params: unknown[] = []): Promise<void> {
    await this.pool.query(toPgPlaceholders(sql), params);
  }

  async execScript(sql: string): Promise<void> {
    await this.pool.query(sql);
  }

  async ping(): Promise<{ ok: boolean; latencyMs: number }> {
    const start = performance.now();
    await this.pool.query('SELECT 1');
    return { ok: true, latencyMs: Math.round(performance.now() - start) };
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}
