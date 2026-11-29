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
  await seedDatabase(adapter);
  return adapter;
}
