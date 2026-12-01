import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DbAdapter, DbProvider } from './adapter.js';
import { SqliteAdapter } from './sqliteAdapter.js';
import { PostgresAdapter } from './postgresAdapter.js';
import { seedDatabase } from './seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export async function createDatabase(options?: {
  provider?: DbProvider;
  databaseUrl?: string;
}): Promise<DbAdapter> {
  const provider: DbProvider =
    options?.provider ?? (process.env.DB_PROVIDER === 'postgres' ? 'postgres' : 'sqlite');

  const rawUrl =
    options?.databaseUrl ??
    process.env.DATABASE_URL ??
    path.resolve(__dirname, '../../data/project-dashboard.db');

  const adapter: DbAdapter =
    provider === 'postgres'
      ? new PostgresAdapter(rawUrl)
      : new SqliteAdapter(rawUrl.replace(/^file:/, ''));

  const schemaFile = provider === 'postgres' ? 'schema.pg.sql' : 'schema.sql';
  const schemaSql = fs.readFileSync(path.join(__dirname, schemaFile), 'utf8');
  await adapter.execScript(schemaSql);

  if (provider === 'sqlite') {
    const cols = await adapter.query<{ name: string }>('PRAGMA table_info(meetings)');
    if (!cols.some((c) => c.name === 'completed_action_items')) {
      await adapter.execute("ALTER TABLE meetings ADD COLUMN completed_action_items TEXT NOT NULL DEFAULT '[]'");
    }
  } else {
    await adapter.execute(
      "ALTER TABLE meetings ADD COLUMN IF NOT EXISTS completed_action_items TEXT NOT NULL DEFAULT '[]'"
    );
  }

  await seedDatabase(adapter);
  return adapter;
}
