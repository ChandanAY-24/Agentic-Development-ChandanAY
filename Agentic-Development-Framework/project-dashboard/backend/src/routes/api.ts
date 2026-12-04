import { FastifyInstance, FastifyReply } from 'fastify';
import { DbAdapter } from '../db/adapter.js';
import { writeLog } from '../services/logger.js';
import { resolveWorkspaceRoot } from '../services/workspaceScanner.js';
import { startWorkspaceWatcher, syncWorkspaceToDb } from '../services/workspaceSync.js';
import { registerChatRoutes } from './chatRoutes.js';
import { getSettings, RouteContext } from './helpers.js';
import { registerMeetingsRoutes } from './meetingsRoutes.js';
import { registerProjectsRoutes } from './projectsRoutes.js';
import { registerStudioRoutes } from './studioRoutes.js';
import { registerWorkspaceRoutes } from './workspaceRoutes.js';

export async function registerApiRoutes(app: FastifyInstance, db: DbAdapter): Promise<void> {
  const sseClients = new Set<FastifyReply>();
  const broadcast = (event: string, data: Record<string, unknown>) => {
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const client of sseClients) {
      try {
        client.raw.write(payload);
      } catch {
        sseClients.delete(client);
      }
    }
  };

  let stopWatcher: (() => void) | null = null;
  const attachWatcher = async () => {
    if (stopWatcher) stopWatcher();
    const settings = await getSettings(db);
    const root = resolveWorkspaceRoot(settings.workspaceRoot);
    stopWatcher = startWorkspaceWatcher(root, async (reason) => {
      try {
        await syncWorkspaceToDb(db, root);
        broadcast('workspace-updated', { reason, timestamp: new Date().toISOString() });
      } catch (err) {
        writeLog('error.log', `Auto-sync watcher error: ${String(err)}`);
      }
    });
  };
  await attachWatcher();
  app.addHook('onClose', async () => {
    if (stopWatcher) stopWatcher();
  });

  const ctx: RouteContext = { db, broadcast, attachWatcher };
  registerWorkspaceRoutes(app, ctx, sseClients);
  registerProjectsRoutes(app, ctx);
  registerMeetingsRoutes(app, ctx);
  registerChatRoutes(app, ctx);
  registerStudioRoutes(app, ctx);
}
