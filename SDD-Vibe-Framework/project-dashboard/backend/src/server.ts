import Fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import { DbAdapter } from './db/adapter.js';
import { createDatabase } from './db/database.js';
import { registerApiRoutes } from './routes/api.js';
import { writeLog } from './services/logger.js';

export async function buildServer(db: DbAdapter): Promise<FastifyInstance> {
  const app = Fastify({ logger: false });
  await app.register(cors, { origin: true });
  await registerApiRoutes(app, db);
  app.setErrorHandler((err, _req, reply) => {
    const message = err instanceof Error ? err.message : 'Internal Server Error';
    writeLog('error.log', message);
    reply.code(500).send({ error: message });
  });
  return app;
}

async function start() {
  const port = Number(process.env.PORT ?? 4000);
  const db = await createDatabase();
  const app = await buildServer(db);
  await app.listen({ port, host: '0.0.0.0' });
  writeLog('server.log', `Backend listening on http://localhost:${port} (${db.provider})`);
  console.log(`project-dashboard backend running at http://localhost:${port} [DB: ${db.provider}]`);
}

if (process.argv[1]?.endsWith('server.ts') || process.argv[1]?.endsWith('server.js')) {
  start().catch((err) => {
    writeLog('error.log', String(err));
    console.error(err);
    process.exit(1);
  });
}
