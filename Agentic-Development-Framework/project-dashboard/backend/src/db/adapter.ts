export type DbProvider = 'sqlite' | 'postgres';

export interface DbAdapter {
  readonly provider: DbProvider;
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  execute(sql: string, params?: unknown[]): Promise<void>;
  execScript(sql: string): Promise<void>;
  ping(): Promise<{ ok: boolean; latencyMs: number }>;
  close(): Promise<void>;
}
