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
  const primarySchemaPath = path.join(__dirname, schemaFile);
  const fallbackSchemaPath = path.resolve(__dirname, '../../src/db', schemaFile);
  const schemaPath = fs.existsSync(primarySchemaPath) ? primarySchemaPath : fallbackSchemaPath;
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  await adapter.execScript(schemaSql);

  if (provider === 'sqlite') {
    const cols = await adapter.query<{ name: string }>('PRAGMA table_info(meetings)');
    const existingCols = new Set(cols.map((c) => c.name));
    const sqliteMigrations: Array<[string, string]> = [
      ['completed_action_items', "TEXT NOT NULL DEFAULT '[]'"],
      ['provider', "TEXT NOT NULL DEFAULT 'custom'"],
      ['meeting_url', "TEXT NOT NULL DEFAULT ''"],
      ['external_meeting_id', "TEXT NOT NULL DEFAULT ''"],
      ['passcode', "TEXT NOT NULL DEFAULT ''"],
      ['location_label', "TEXT NOT NULL DEFAULT 'Video call'"],
      ['recording_url', "TEXT NOT NULL DEFAULT ''"],
      ['embeddable', 'INTEGER NOT NULL DEFAULT 0'],
      ['presentation_mode', 'INTEGER NOT NULL DEFAULT 0'],
    ];
    for (const [colName, colDef] of sqliteMigrations) {
      if (!existingCols.has(colName)) {
        await adapter.execute(`ALTER TABLE meetings ADD COLUMN ${colName} ${colDef}`);
      }
    }
    const chatCols = await adapter.query<{ name: string }>('PRAGMA table_info(chat_messages)');
    const existingChatCols = new Set(chatCols.map((c) => c.name));
    const chatMigrations: Array<[string, string]> = [
      ['thread_id', "TEXT NOT NULL DEFAULT 'main'"],
      ['target_agent', 'TEXT'],
      ['mode', "TEXT NOT NULL DEFAULT 'deterministic'"],
      ['citations_json', 'TEXT'],
      ['intent_gate_json', 'TEXT'],
      ['tokens_used', 'INTEGER NOT NULL DEFAULT 0'],
    ];
    for (const [colName, colDef] of chatMigrations) {
      if (!existingChatCols.has(colName)) {
        await adapter.execute(`ALTER TABLE chat_messages ADD COLUMN ${colName} ${colDef}`);
      }
    }
    await adapter.execute('CREATE INDEX IF NOT EXISTS idx_chat_messages_thread_id ON chat_messages(thread_id)');
  } else {
    const pgMigrations: Array<[string, string]> = [
      ['completed_action_items', "TEXT NOT NULL DEFAULT '[]'"],
      ['provider', "TEXT NOT NULL DEFAULT 'custom'"],
      ['meeting_url', "TEXT NOT NULL DEFAULT ''"],
      ['external_meeting_id', "TEXT NOT NULL DEFAULT ''"],
      ['passcode', "TEXT NOT NULL DEFAULT ''"],
      ['location_label', "TEXT NOT NULL DEFAULT 'Video call'"],
      ['recording_url', "TEXT NOT NULL DEFAULT ''"],
      ['embeddable', 'BOOLEAN NOT NULL DEFAULT FALSE'],
      ['presentation_mode', 'BOOLEAN NOT NULL DEFAULT FALSE'],
    ];
    for (const [colName, colDef] of pgMigrations) {
      await adapter.execute(`ALTER TABLE meetings ADD COLUMN IF NOT EXISTS ${colName} ${colDef}`);
    }
    const pgChatMigrations: Array<[string, string]> = [
      ['thread_id', "TEXT NOT NULL DEFAULT 'main'"],
      ['target_agent', 'TEXT'],
      ['mode', "TEXT NOT NULL DEFAULT 'deterministic'"],
      ['citations_json', 'TEXT'],
      ['intent_gate_json', 'TEXT'],
      ['tokens_used', 'INTEGER NOT NULL DEFAULT 0'],
    ];
    for (const [colName, colDef] of pgChatMigrations) {
      await adapter.execute(`ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS ${colName} ${colDef}`);
    }
  }

  await seedDatabase(adapter);
  return adapter;
}
