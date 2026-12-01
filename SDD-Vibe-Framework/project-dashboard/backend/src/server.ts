import Fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import { DbAdapter } from './db/adapter.js';
import { createDatabase } from './db/database.js';
import { registerApiRoutes } from './routes/api.js';
import { writeLog } from './services/logger.js';

export async function buildServer(db: DbAdapter): Promise<FastifyInstance> {
  const app = Fastify({ logger: false });
  const allowedOrigins = (process.env.CORS_ORIGIN ?? 'http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  await app.register(cors, {
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        cb(null, true);
        return;
      }
      cb(new Error('Origin not allowed by CORS'), false);
    },
  });

  const apiToken = process.env.DASHBOARD_API_TOKEN?.trim();
  if (apiToken) {
    app.addHook('onRequest', async (req, reply) => {
      if (req.url === '/api/v1/health' || req.method === 'OPTIONS') return;
      const auth = req.headers.authorization;
      const tokenParam = (req.query as Record<string, string | undefined>)?.token;
      if (auth === `Bearer ${apiToken}` || tokenParam === apiToken) return;
      return reply.code(401).send({ error: 'Unauthorized' });
    });
  }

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
  const host = process.env.HOST ?? '127.0.0.1';
  const db = await createDatabase();
  const app = await buildServer(db);
  await app.listen({ port, host });
  writeLog('server.log', `Backend listening on http://${host}:${port} (${db.provider})`);
  console.log(`project-dashboard backend running at http://${host}:${port} [DB: ${db.provider}]`);
}

if (process.argv[1]?.endsWith('server.ts') || process.argv[1]?.endsWith('server.js')) {
  start().catch((err) => {
    writeLog('error.log', String(err));
    console.error(err);
    process.exit(1);
  });
}
