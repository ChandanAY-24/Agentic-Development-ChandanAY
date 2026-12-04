import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { FastifyInstance, FastifyReply } from 'fastify';
import { buildDefaultSettings } from '../db/seed.js';
import {
  dispatchToLocalAgentCli,
  InboxStatus,
  queueDashboardRequest,
  readDashboardInbox,
  updateInboxStatus,
} from '../services/agentBridge.js';
import { resolveWorkspaceRoot } from '../services/workspaceScanner.js';
import { syncWorkspaceToDb } from '../services/workspaceSync.js';
import {
  asBody,
  buildBootstrapPayload,
  getSettings,
  newId,
  resolveDefaultMemberId,
  resolveDefaultProjectId,
  RouteContext,
} from './helpers.js';

export function registerWorkspaceRoutes(
  app: FastifyInstance,
  ctx: RouteContext,
  sseClients: Set<FastifyReply>
): void {
  const { db, broadcast, attachWatcher } = ctx;

  app.get('/api/v1/health', async () => {
    const ping = await db.ping();
    return {
      ok: ping.ok,
      dbProvider: db.provider,
      latencyMs: ping.latencyMs,
      authRequired: Boolean(process.env.DASHBOARD_API_TOKEN?.trim()),
      timestamp: new Date().toISOString(),
    };
  });

  app.get('/api/v1/workspace/events', async (req, reply) => {
    reply.hijack();
    const headers: Record<string, string> = {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    };
    if (req.headers.origin) {
      headers['Access-Control-Allow-Origin'] = req.headers.origin;
    }
    reply.raw.writeHead(200, headers);
    reply.raw.write(`event: connected\ndata: ${JSON.stringify({ timestamp: new Date().toISOString() })}\n\n`);
    sseClients.add(reply);
    req.raw.on('close', () => {
      sseClients.delete(reply);
    });
  });

  app.get('/api/v1/bootstrap', async () => {
    return buildBootstrapPayload(db);
  });

  app.get('/api/v1/agent/pending', async () => {
    const settings = await getSettings(db);
    const root = resolveWorkspaceRoot(settings.workspaceRoot);
    const inbox = readDashboardInbox(root).filter((i) => i.status !== 'DONE');
    const tasks = await db.query<Record<string, unknown>>(
      "SELECT * FROM tasks WHERE status != 'done'"
    );
    return { workspaceRoot: root, inbox, openTasks: tasks };
  });

  app.post('/api/v1/agent/dispatch', async (req, reply) => {
    const body = req.body as { kind?: string; target?: string; instruction?: string };
    const instruction = String(body.instruction ?? '').trim();
    if (!instruction) return reply.code(400).send({ error: 'instruction is required' });
    const settings = await getSettings(db);
    const root = resolveWorkspaceRoot(settings.workspaceRoot);
    const item = queueDashboardRequest(root, {
      kind: body.kind ?? 'feature',
      target: body.target ?? 'workspace',
      instruction,
    });
    const cliTriggered = dispatchToLocalAgentCli(root, instruction);
    broadcast('workspace-updated', { reason: 'agent-dispatch', timestamp: new Date().toISOString() });
    return reply.code(201).send({ item, cliTriggered });
  });

  app.post('/api/v1/agent/inbox/:id/status', async (req, reply) => {
    const { id } = req.params as { id: string };
    const body = req.body as { status?: InboxStatus };
    const status: InboxStatus =
      body.status === 'DONE' || body.status === 'IN_PROGRESS' ? body.status : 'PENDING';
    const settings = await getSettings(db);
    const root = resolveWorkspaceRoot(settings.workspaceRoot);
    const updated = updateInboxStatus(root, id, status);
    if (!updated) return reply.code(404).send({ error: 'Inbox item not found' });
    broadcast('workspace-updated', { reason: 'inbox-status', timestamp: new Date().toISOString() });
    return updated;
  });

  app.post('/api/v1/workspace/sync', async () => {
    const settings = await getSettings(db);
    const scan = await syncWorkspaceToDb(db, settings.workspaceRoot);
    broadcast('workspace-updated', { reason: 'manual-sync', timestamp: scan.lastSyncedAt });
    return buildBootstrapPayload(db, scan);
  });

  app.post('/api/v1/workspace/check', async () => {
    const execFileAsync = promisify(execFile);
    const settings = await getSettings(db);
    const root = resolveWorkspaceRoot(settings.workspaceRoot);
    const runScript = async (scriptRel: string, extraArgs: string[] = []) => {
      const scriptPath = path.join(root, scriptRel);
      if (!fs.existsSync(scriptPath)) {
        return { ok: false, output: `${scriptRel} not found in ${root}` };
      }
      for (const py of ['python', 'python3']) {
        try {
          const { stdout, stderr } = await execFileAsync(py, [scriptPath, ...extraArgs], {
            cwd: root,
            timeout: 15000,
          });
          return { ok: true, output: (stdout || stderr || 'OK').trim() };
        } catch (err: unknown) {
          const e = err as { code?: string | number; stdout?: string; stderr?: string; message?: string };
          if (e.code === 'ENOENT') continue;
          return { ok: false, output: (e.stdout || e.stderr || e.message || 'Failed').trim() };
        }
      }
      return { ok: false, output: 'Python runtime not found on PATH' };
    };

    const [docs, manifest, aeo, aiSecurity] = await Promise.all([
      runScript('scripts/check_docs.py'),
      runScript('scripts/manifest.py', ['--check']),
      fs.existsSync(path.join(root, 'scripts', 'check_aeo.py'))
        ? runScript('scripts/check_aeo.py', ['--check'])
        : Promise.resolve({ ok: true, output: 'check_aeo.py not present (skipped)' }),
      fs.existsSync(path.join(root, 'scripts', 'ai_security_check.py'))
        ? runScript('scripts/ai_security_check.py')
        : Promise.resolve({ ok: true, output: 'ai_security_check.py not present (skipped)' }),
    ]);
    return {
      docsOk: docs.ok,
      manifestOk: manifest.ok,
      aeoOk: aeo.ok,
      aiSecurityOk: aiSecurity.ok,
      docsOutput: docs.output,
      manifestOutput: manifest.output,
      aeoOutput: aeo.output,
      aiSecurityOutput: aiSecurity.output,
      checkedAt: new Date().toISOString(),
    };
  });

  app.get('/api/v1/workspace/skills', async (req, reply) => {
    const execFileAsync = promisify(execFile);
    const q = (req.query ?? {}) as { command?: string; team?: string; domain?: string; track?: string; fde?: string };
    const settings = await getSettings(db);
    const root = resolveWorkspaceRoot(settings.workspaceRoot);
    const resolverPath = path.join(root, 'scripts', 'resolve_skills.py');
    if (!fs.existsSync(resolverPath)) {
      return reply.code(404).send({ error: 'scripts/resolve_skills.py not found in workspace' });
    }
    const args = [resolverPath, '--json'];
    if (q.command?.trim()) args.push('--command', q.command.trim());
    if (q.team?.trim()) args.push('--team', q.team.trim());
    if (q.domain?.trim()) args.push('--domain', q.domain.trim().toLowerCase());
    if (q.track?.trim()) args.push('--track', q.track.trim().toUpperCase());
    if (q.fde === '1' || q.fde === 'true') args.push('--fde');

    for (const py of ['python', 'python3']) {
      try {
        const { stdout } = await execFileAsync(py, args, { cwd: root, timeout: 10000 });
        return JSON.parse(stdout);
      } catch (err: unknown) {
        const e = err as { code?: string | number; stderr?: string; message?: string };
        if (e.code === 'ENOENT') continue;
        return reply.code(500).send({ error: e.stderr || e.message || 'Skill resolution failed' });
      }
    }
    return reply.code(500).send({ error: 'Python runtime not found on PATH' });
  });

  app.get('/api/v1/workspace/doc', async (req, reply) => {
    const query = (req.query ?? {}) as { path?: string };
    const rel = String(query.path ?? '').trim().replace(/\\/g, '/').replace(/^\/+/, '');
    if (!rel) return reply.code(400).send({ error: 'path query parameter is required' });
    const settings = await getSettings(db);
    const root = path.resolve(resolveWorkspaceRoot(settings.workspaceRoot));
    const resolved = path.resolve(root, rel);
    const allowedRoots = [
      path.resolve(root, 'docs'),
      path.resolve(root, 'logs'),
      path.resolve(root, 'project-dashboard', 'docs'),
      path.resolve(root, 'project-dashboard', 'logs'),
    ];
    const isAllowed = allowedRoots.some((base) => {
      const prefix = base.endsWith(path.sep) ? base : `${base}${path.sep}`;
      return resolved === base || resolved.startsWith(prefix);
    });
    if (!isAllowed) {
      return reply.code(403).send({ error: 'Access denied: path must reside inside docs/ or logs/' });
    }
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
      return reply.code(404).send({ error: 'Document not found' });
    }
    const stat = fs.statSync(resolved);
    const content = fs.readFileSync(resolved, 'utf8');
    return {
      path: rel,
      content,
      bytes: stat.size,
      updatedAt: stat.mtime.toISOString(),
    };
  });

  app.patch('/api/v1/workspace/features/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const body = asBody(req.body);
    const nextStatus = String(body.status ?? '').trim().toUpperCase();
    const allowed = new Set(['PROTOTYPE', 'DRAFT', 'IN REVIEW', 'IN_REVIEW', 'APPROVED']);
    if (!allowed.has(nextStatus)) {
      return reply.code(400).send({ error: 'Invalid feature status' });
    }
    const normalizedStatus = nextStatus === 'IN_REVIEW' ? 'IN REVIEW' : nextStatus;
    const settings = await getSettings(db);
    const root = resolveWorkspaceRoot(settings.workspaceRoot);
    const specPath = path.join(root, 'docs', 'spec.md');
    let updated = false;

    if (fs.existsSync(specPath)) {
      const lines = fs.readFileSync(specPath, 'utf8').split(/\r?\n/);
      const nextLines = lines.map((line) => {
        if (!line.startsWith('|')) return line;
        const cells = line.split('|').slice(1, -1).map((c) => c.trim());
        if (cells.length >= 6 && cells[0].toLowerCase() === id.toLowerCase()) {
          cells[3] = normalizedStatus;
          if (normalizedStatus === 'APPROVED') {
            cells[4] = 'Approved';
            cells[5] = new Date().toISOString().slice(0, 10);
          }
          updated = true;
          return `| ${cells.join(' | ')} |`;
        }
        return line;
      });
      if (updated) {
        fs.writeFileSync(specPath, nextLines.join('\n'), 'utf8');
      }
    }

    if (!updated) {
      return reply.code(404).send({ error: `Feature ${id} not found in docs/spec.md` });
    }

    const now = new Date().toISOString();
    await db.execute(
      `INSERT INTO project_updates (id, project_id, author_id, update_type, summary, commit_ref, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [newId('upd'), await resolveDefaultProjectId(db), await resolveDefaultMemberId(db), 'spec', `${id} transitioned to ${normalizedStatus}`, id, now]
    );
    await syncWorkspaceToDb(db, root);
    broadcast('workspace-updated', { reason: 'feature-status-updated', timestamp: now });
    return { id, status: normalizedStatus, updatedAt: now };
  });

  app.post('/api/v1/workspace/reset', async () => {
    await db.execute('DELETE FROM project_updates');
    await db.execute('DELETE FROM tasks');
    await db.execute('DELETE FROM meetings');
    await db.execute('DELETE FROM token_events');
    await db.execute('DELETE FROM chat_messages');
    await db.execute('DELETE FROM team_boards');
    await db.execute('DELETE FROM projects');
    await db.execute('DELETE FROM members');
    const defaults = buildDefaultSettings();
    await db.execute('UPDATE settings SET payload = ? WHERE id = ?', [JSON.stringify(defaults), 'default']);
    const scan = await syncWorkspaceToDb(db, defaults.workspaceRoot);
    await attachWatcher();
    broadcast('workspace-updated', { reason: 'reset', timestamp: scan.lastSyncedAt });
    return buildBootstrapPayload(db, scan);
  });
}
