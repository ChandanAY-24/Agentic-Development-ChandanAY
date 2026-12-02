import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { FastifyInstance, FastifyReply } from 'fastify';
import { DbAdapter, DbProvider } from '../db/adapter.js';
import { buildDefaultSettings, DEFAULT_SETTINGS } from '../db/seed.js';
import { SqliteAdapter } from '../db/sqliteAdapter.js';
import { PostgresAdapter } from '../db/postgresAdapter.js';
import { calculateTokenCostUsd, ModelPricingRule } from '../services/telemetryService.js';
import { writeLog } from '../services/logger.js';
import { resolveWorkspaceRoot, scanWorkspace, WorkspaceScanResult } from '../services/workspaceScanner.js';
import { startWorkspaceWatcher, syncWorkspaceToDb } from '../services/workspaceSync.js';
import {
  dispatchToLocalAgentCli,
  InboxStatus,
  queueDashboardRequest,
  readDashboardInbox,
  syncTaskToDocs,
  updateInboxStatus,
} from '../services/agentBridge.js';

function parseJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string') return (raw as T) ?? fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 12)}`;
}

function finiteNumber(value: unknown, fallback = 0): number {
  const num = Number(value ?? fallback);
  return Number.isFinite(num) ? num : fallback;
}

function asBody(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
}

async function getSettings(db: DbAdapter) {
  const rows = await db.query<{ payload: string }>('SELECT payload FROM settings WHERE id = ?', ['default']);
  return rows[0] ? parseJson(rows[0].payload, DEFAULT_SETTINGS) : DEFAULT_SETTINGS;
}

async function resolveDefaultProjectId(db: DbAdapter): Promise<string> {
  const rows = await db.query<{ id: string }>('SELECT id FROM projects ORDER BY updated_at DESC LIMIT 1');
  return rows[0]?.id ?? 'proj-workspace';
}

async function resolveDefaultMemberId(db: DbAdapter): Promise<string> {
  const rows = await db.query<{ id: string }>('SELECT id FROM members LIMIT 1');
  return rows[0]?.id ?? 'mem-lead';
}

async function buildBootstrapPayload(db: DbAdapter, scan?: WorkspaceScanResult) {
  const settings = await getSettings(db);
  const activeScan = scan ?? (await syncWorkspaceToDb(db, settings.workspaceRoot));

  const [projects, updates, tasks, meetings, members, tokenEvents, chatMessages, teamBoards] =
    await Promise.all([
      db.query<Record<string, unknown>>('SELECT * FROM projects ORDER BY updated_at DESC'),
      db.query<Record<string, unknown>>('SELECT * FROM project_updates ORDER BY created_at DESC'),
      db.query<Record<string, unknown>>('SELECT * FROM tasks'),
      db.query<Record<string, unknown>>('SELECT * FROM meetings ORDER BY scheduled_at ASC'),
      db.query<Record<string, unknown>>('SELECT * FROM members'),
      db.query<Record<string, unknown>>('SELECT * FROM token_events ORDER BY created_at DESC'),
      db.query<Record<string, unknown>>('SELECT * FROM chat_messages ORDER BY created_at ASC'),
      db.query<Record<string, unknown>>('SELECT * FROM team_boards'),
    ]);

  return {
    projects: projects.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      repoPath: p.repo_path,
      branch: p.branch,
      techStack: parseJson<string[]>(p.tech_stack, []),
      specStatus: p.spec_status,
      status: p.status,
      progress: Number(p.progress),
      updatedAt: p.updated_at,
    })),
    updates: updates.map((u) => ({
      id: u.id,
      projectId: u.project_id,
      authorId: u.author_id,
      updateType: u.update_type,
      summary: u.summary,
      commitRef: u.commit_ref ?? undefined,
      createdAt: u.created_at,
    })),
    tasks: tasks.map((t) => ({
      id: t.id,
      projectId: t.project_id,
      assigneeId: t.assignee_id,
      title: t.title,
      status: t.status,
      priority: t.priority,
      dueDate: t.due_date,
      estimatedTokens: Number(t.estimated_tokens),
      tier: t.tier,
    })),
    meetings: meetings.map((m) => ({
      id: m.id,
      projectId: m.project_id,
      title: m.title,
      scheduledAt: m.scheduled_at,
      durationMin: Number(m.duration_min),
      status: m.status,
      agenda: m.agenda,
      attendeeIds: parseJson<string[]>(m.attendee_ids, []),
      sessionTokens: Number(m.session_tokens),
      actionItems: parseJson<string[]>(m.action_items, []),
      completedActionItems: parseJson<number[]>(m.completed_action_items, []),
    })),
    members: members.map((m) => ({
      id: m.id,
      name: m.name,
      role: m.role,
      kind: m.kind,
      status: m.status,
      avatarInitials: m.avatar_initials,
      accentColor: m.accent_color,
      defaultTier: m.default_tier ?? undefined,
    })),
    tokenEvents: tokenEvents.map((e) => ({
      id: e.id,
      projectId: e.project_id,
      taskId: e.task_id ?? undefined,
      memberId: e.member_id,
      model: e.model,
      tier: e.tier,
      command: e.command,
      inputTokens: Number(e.input_tokens),
      outputTokens: Number(e.output_tokens),
      cachedTokens: Number(e.cached_tokens),
      costUsd: Number(e.cost_usd),
      createdAt: e.created_at,
    })),
    settings,
    chatMessages: chatMessages.map((c) => ({
      id: c.id,
      senderId: c.sender_id,
      content: c.content,
      kind: c.kind,
      durationSec: Number(c.duration_sec ?? 0),
      createdAt: c.created_at,
    })),
    teamBoards: teamBoards.map((b) => ({
      id: b.id,
      name: b.name,
      subtitle: b.subtitle,
      memberIds: parseJson<string[]>(b.member_ids, []),
      accentStyle: b.accent_style,
    })),
    workspaceContext: {
      workspaceRoot: activeScan.workspaceRoot,
      gitBranch: activeScan.gitBranch,
      gitDirtyCount: activeScan.gitDirtyCount,
      gitDirtyFiles: activeScan.gitDirtyFiles,
      frameworkVersion: activeScan.frameworkVersion,
      features: activeScan.features,
      commands: activeScan.commands,
      decisions: activeScan.decisions,
      logs: activeScan.logs,
      inbox: activeScan.inbox,
      skillTriggersAvailable: activeScan.skillTriggersAvailable,
      aeoReady: activeScan.aeoReady,
      lastSyncedAt: activeScan.lastSyncedAt,
    },
  };
}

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

  app.get('/api/v1/health', async () => {
    const ping = await db.ping();
    return { ok: ping.ok, dbProvider: db.provider, latencyMs: ping.latencyMs, timestamp: new Date().toISOString() };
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

    const [docs, manifest, aeo] = await Promise.all([
      runScript('scripts/check_docs.py'),
      runScript('scripts/manifest.py', ['--check']),
      fs.existsSync(path.join(root, 'scripts', 'check_aeo.py'))
        ? runScript('scripts/check_aeo.py', ['--check'])
        : Promise.resolve({ ok: true, output: 'check_aeo.py not present (skipped)' }),
    ]);
    return {
      docsOk: docs.ok,
      manifestOk: manifest.ok,
      aeoOk: aeo.ok,
      docsOutput: docs.output,
      manifestOutput: manifest.output,
      aeoOutput: aeo.output,
      checkedAt: new Date().toISOString(),
    };
  });

  app.get('/api/v1/workspace/skills', async (req, reply) => {
    const execFileAsync = promisify(execFile);
    const q = (req.query ?? {}) as { command?: string; team?: string; track?: string; fde?: string };
    const settings = await getSettings(db);
    const root = resolveWorkspaceRoot(settings.workspaceRoot);
    const resolverPath = path.join(root, 'scripts', 'resolve_skills.py');
    if (!fs.existsSync(resolverPath)) {
      return reply.code(404).send({ error: 'scripts/resolve_skills.py not found in workspace' });
    }
    const args = [resolverPath, '--json'];
    if (q.command?.trim()) args.push('--command', q.command.trim());
    if (q.team?.trim()) args.push('--team', q.team.trim());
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

  app.post('/api/v1/projects', async (req, reply) => {
    const body = asBody(req.body);
    const id = newId('proj');
    const updatedAt = new Date().toISOString();
    await db.execute(
      `INSERT INTO projects (id, name, description, repo_path, branch, tech_stack, spec_status, status, progress, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        String(body.name ?? 'untitled-project'),
        String(body.description ?? ''),
        String(body.repoPath ?? ''),
        String(body.branch ?? 'main'),
        JSON.stringify(Array.isArray(body.techStack) ? body.techStack : []),
        String(body.specStatus ?? 'PROTOTYPE'),
        String(body.status ?? 'active'),
        finiteNumber(body.progress, 0),
        updatedAt,
      ]
    );
    writeLog('server.log', `Created project ${id}`);
    return reply.code(201).send({ id, ...body, updatedAt });
  });

  app.patch('/api/v1/projects/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const body = asBody(req.body) as { status?: string; progress?: number; branch?: string; specStatus?: string };
    const sets: string[] = [];
    const params: unknown[] = [];
    if (body.status !== undefined) { sets.push('status = ?'); params.push(String(body.status)); }
    if (body.progress !== undefined) { sets.push('progress = ?'); params.push(finiteNumber(body.progress, 0)); }
    if (body.branch !== undefined) { sets.push('branch = ?'); params.push(String(body.branch)); }
    if (body.specStatus !== undefined) { sets.push('spec_status = ?'); params.push(String(body.specStatus)); }
    if (sets.length === 0) return reply.code(400).send({ error: 'No fields to update' });
    sets.push('updated_at = ?');
    params.push(new Date().toISOString(), id);
    await db.execute(`UPDATE projects SET ${sets.join(', ')} WHERE id = ?`, params);
    const rows = await db.query<Record<string, unknown>>('SELECT * FROM projects WHERE id = ?', [id]);
    if (!rows[0]) return reply.code(404).send({ error: 'Project not found' });
    const p = rows[0];
    return {
      id: p.id,
      name: p.name,
      description: p.description,
      repoPath: p.repo_path,
      branch: p.branch,
      techStack: parseJson<string[]>(p.tech_stack, []),
      specStatus: p.spec_status,
      status: p.status,
      progress: Number(p.progress),
      updatedAt: p.updated_at,
    };
  });

  app.post('/api/v1/projects/:id/updates', async (req, reply) => {
    const { id: projectId } = req.params as { id: string };
    const existing = await db.query<{ id: string }>('SELECT id FROM projects WHERE id = ?', [projectId]);
    if (!existing[0]) return reply.code(404).send({ error: 'Project not found' });
    const body = asBody(req.body);
    const id = newId('upd');
    const createdAt = new Date().toISOString();
    const authorId = body.authorId ? String(body.authorId) : await resolveDefaultMemberId(db);
    await db.execute(
      `INSERT INTO project_updates (id, project_id, author_id, update_type, summary, commit_ref, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        projectId,
        authorId,
        String(body.updateType ?? 'commit'),
        String(body.summary ?? ''),
        body.commitRef ? String(body.commitRef) : null,
        createdAt,
      ]
    );
    await db.execute('UPDATE projects SET updated_at = ? WHERE id = ?', [createdAt, projectId]);
    writeLog('server.log', `Project update ${id} on ${projectId}`);
    return reply.code(201).send({ id, projectId, authorId, ...body, createdAt });
  });

  app.post('/api/v1/tasks', async (req, reply) => {
    const body = asBody(req.body);
    const id = newId('task');
    const projectId = body.projectId ? String(body.projectId) : await resolveDefaultProjectId(db);
    const assigneeId = body.assigneeId ? String(body.assigneeId) : await resolveDefaultMemberId(db);
    await db.execute(
      `INSERT INTO tasks (id, project_id, assignee_id, title, status, priority, due_date, estimated_tokens, tier)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        projectId,
        assigneeId,
        String(body.title ?? ''),
        String(body.status ?? 'backlog'),
        String(body.priority ?? 'medium'),
        String(body.dueDate ?? new Date().toISOString().slice(0, 10)),
        finiteNumber(body.estimatedTokens, 0),
        String(body.tier ?? 'standard'),
      ]
    );
    const settings = await getSettings(db);
    const root = resolveWorkspaceRoot(settings.workspaceRoot);
    syncTaskToDocs(root, {
      id,
      title: String(body.title ?? ''),
      status: String(body.status ?? 'backlog'),
      priority: String(body.priority ?? 'medium'),
    });
    queueDashboardRequest(root, {
      kind: 'task',
      target: id,
      instruction: `Develop task ${id}: ${String(body.title ?? '')}`,
    });
    broadcast('workspace-updated', { reason: 'task-created', timestamp: new Date().toISOString() });
    return reply.code(201).send({ id, projectId, assigneeId, ...body });
  });

  app.patch('/api/v1/tasks/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const body = req.body as { status?: string; dueDate?: string; priority?: string; assigneeId?: string };
    const sets: string[] = [];
    const params: unknown[] = [];
    if (body.status !== undefined) { sets.push('status = ?'); params.push(body.status); }
    if (body.dueDate !== undefined) { sets.push('due_date = ?'); params.push(body.dueDate); }
    if (body.priority !== undefined) { sets.push('priority = ?'); params.push(body.priority); }
    if (body.assigneeId !== undefined) { sets.push('assignee_id = ?'); params.push(body.assigneeId); }
    if (sets.length === 0) return reply.code(400).send({ error: 'No task fields provided' });
    params.push(id);
    await db.execute(`UPDATE tasks SET ${sets.join(', ')} WHERE id = ?`, params);
    const rows = await db.query<Record<string, unknown>>('SELECT * FROM tasks WHERE id = ?', [id]);
    if (!rows[0]) return reply.code(404).send({ error: 'Task not found' });
    const t = rows[0];
    const settings = await getSettings(db);
    syncTaskToDocs(resolveWorkspaceRoot(settings.workspaceRoot), {
      id: String(t.id),
      title: String(t.title),
      status: String(t.status),
      priority: String(t.priority),
    });
    broadcast('workspace-updated', { reason: 'task-updated', timestamp: new Date().toISOString() });
    return {
      id: t.id,
      projectId: t.project_id,
      assigneeId: t.assignee_id,
      title: t.title,
      status: t.status,
      priority: t.priority,
      dueDate: t.due_date,
      estimatedTokens: Number(t.estimated_tokens),
      tier: t.tier,
    };
  });

  app.post('/api/v1/meetings', async (req, reply) => {
    const body = asBody(req.body);
    const id = newId('meet');
    const projectId = body.projectId ? String(body.projectId) : await resolveDefaultProjectId(db);
    await db.execute(
      `INSERT INTO meetings (id, project_id, title, scheduled_at, duration_min, status, agenda, attendee_ids, session_tokens, action_items)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        projectId,
        String(body.title ?? ''),
        String(body.scheduledAt ?? new Date().toISOString()),
        finiteNumber(body.durationMin, 30),
        String(body.status ?? 'upcoming'),
        String(body.agenda ?? ''),
        JSON.stringify(Array.isArray(body.attendeeIds) ? body.attendeeIds : []),
        finiteNumber(body.sessionTokens, 0),
        JSON.stringify(Array.isArray(body.actionItems) ? body.actionItems : []),
      ]
    );
    return reply.code(201).send({ id, projectId, ...body });
  });

  app.patch('/api/v1/meetings/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const body = asBody(req.body) as { status?: string; actionItems?: string[]; completedActionItems?: number[] };
    const sets: string[] = [];
    const params: unknown[] = [];
    if (body.status !== undefined) { sets.push('status = ?'); params.push(String(body.status)); }
    if (body.actionItems !== undefined) { sets.push('action_items = ?'); params.push(JSON.stringify(body.actionItems)); }
    if (body.completedActionItems !== undefined) {
      const clean = Array.isArray(body.completedActionItems)
        ? body.completedActionItems.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n >= 0)
        : [];
      sets.push('completed_action_items = ?');
      params.push(JSON.stringify(clean));
    }
    if (sets.length === 0) return reply.code(400).send({ error: 'No meeting fields provided' });
    params.push(id);
    await db.execute(`UPDATE meetings SET ${sets.join(', ')} WHERE id = ?`, params);
    const rows = await db.query<Record<string, unknown>>('SELECT * FROM meetings WHERE id = ?', [id]);
    if (!rows[0]) return reply.code(404).send({ error: 'Meeting not found' });
    const m = rows[0];
    return {
      id: m.id,
      projectId: m.project_id,
      title: m.title,
      scheduledAt: m.scheduled_at,
      durationMin: Number(m.duration_min),
      status: m.status,
      agenda: m.agenda,
      attendeeIds: parseJson<string[]>(m.attendee_ids, []),
      sessionTokens: Number(m.session_tokens),
      actionItems: parseJson<string[]>(m.action_items, []),
      completedActionItems: parseJson<number[]>(m.completed_action_items, []),
    };
  });

  app.get('/api/v1/chat', async () => {
    const rows = await db.query<Record<string, unknown>>('SELECT * FROM chat_messages ORDER BY created_at ASC');
    return rows.map((c) => ({
      id: c.id,
      senderId: c.sender_id,
      content: c.content,
      kind: c.kind,
      durationSec: Number(c.duration_sec ?? 0),
      createdAt: c.created_at,
    }));
  });

  app.post('/api/v1/chat', async (req, reply) => {
    const body = asBody(req.body);
    const id = newId('chat');
    const createdAt = new Date().toISOString();
    const senderId = body.senderId ? String(body.senderId) : await resolveDefaultMemberId(db);
    const content = String(body.content ?? '').trim();
    const kind = String(body.kind ?? 'text');
    const durationSec = finiteNumber(body.durationSec, 0);

    await db.execute(
      `INSERT INTO chat_messages (id, sender_id, content, kind, duration_sec, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
      [id, senderId, content, kind, durationSec, createdAt]
    );

    let agentReply: Record<string, unknown> | null = null;
    if (content.startsWith('/')) {
      const settings = await getSettings(db);
      const scan = scanWorkspace(settings.workspaceRoot);
      const [cmdRaw, ...restParts] = content.split(/\s+/);
      const cmd = cmdRaw.toLowerCase();
      const argText = restParts.join(' ').trim();
      let replyText = '';

      if (cmd === '/status') {
        const dbTasks = await db.query<{ status: string }>('SELECT status FROM tasks');
        const done = dbTasks.filter((t) => t.status === 'done').length;
        replyText = `${scan.projectName} · branch ${scan.gitBranch} (${scan.gitDirtyCount} modified) · ${scan.features.length} specs (${scan.specStatus}) · ${done}/${dbTasks.length} tasks done.`;
      } else if (cmd === '/specs') {
        replyText =
          scan.features.length > 0
            ? scan.features.map((f) => `${f.id} (${f.status}): ${f.title}`).join(' | ')
            : 'No feature specs indexed in docs/spec.md yet.';
      } else if (cmd === '/tasks') {
        const dbTasks = await db.query<{ title: string; status: string }>('SELECT title, status FROM tasks LIMIT 6');
        replyText =
          dbTasks.length > 0
            ? dbTasks.map((t) => `[${t.status}] ${t.title}`).join(' | ')
            : 'No tasks yet. Use /task <title> to create one.';
      } else if (cmd === '/git') {
        replyText =
          scan.gitDirtyFiles.length > 0
            ? `Modified (${scan.gitDirtyCount}): ${scan.gitDirtyFiles.slice(0, 6).join(', ')}`
            : `Branch ${scan.gitBranch} is clean.`;
      } else if (cmd === '/commands') {
        const wfCount = scan.commands.filter((c) => c.category === 'workflow').length;
        const tmCount = scan.commands.filter((c) => c.category === 'team').length;
        replyText =
          scan.commands.length > 0
            ? `Available SDD-Vibe commands (${scan.commands.length}: ${wfCount} workflow + ${tmCount} team): ${scan.commands.slice(0, 10).map((c) => c.command).join(', ')}`
            : 'No .agents/commands/*-ca-agent.md found.';
      } else if (cmd === '/sync') {
        await syncWorkspaceToDb(db, settings.workspaceRoot);
        replyText = `Synced ${scan.projectName} (${scan.features.length} specs, ${scan.recentCommits.length} commits).`;
      } else if (cmd === '/task' && argText) {
        const projectId = await resolveDefaultProjectId(db);
        const taskId = newId('task');
        await db.execute(
          `INSERT INTO tasks (id, project_id, assignee_id, title, status, priority, due_date, estimated_tokens, tier)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [taskId, projectId, senderId, argText, 'backlog', 'medium', new Date().toISOString().slice(0, 10), 0, 'standard']
        );
        syncTaskToDocs(scan.workspaceRoot, { id: taskId, title: argText, status: 'backlog', priority: 'medium' });
        queueDashboardRequest(scan.workspaceRoot, { kind: 'task', target: taskId, instruction: `Develop task ${taskId}: ${argText}` });
        replyText = `Created task "${argText}" in Backlog & queued for agent.`;
      } else if (cmd === '/develop' && argText) {
        const item = queueDashboardRequest(scan.workspaceRoot, {
          kind: 'feature',
          target: scan.projectName,
          instruction: argText,
        });
        const cliTriggered = dispatchToLocalAgentCli(scan.workspaceRoot, argText);
        replyText = item
          ? `Queued ${item.id} in docs/dashboard-inbox.md${cliTriggered ? ' & dispatched to AGENT_CLI_CMD' : ''}: "${argText}"`
          : 'Could not queue request (docs/ not found).';
      } else {
        replyText = 'Commands: /status, /specs, /tasks, /git, /commands, /sync, /task <title>, /develop <instruction>';
      }

      const replyId = newId('chat-agent');
      const replyCreatedAt = new Date().toISOString();
      await db.execute(
        `INSERT INTO chat_messages (id, sender_id, content, kind, duration_sec, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
        [replyId, 'mem-agent-sdd', replyText, 'text', 0, replyCreatedAt]
      );
      agentReply = {
        id: replyId,
        senderId: 'mem-agent-sdd',
        content: replyText,
        kind: 'text',
        durationSec: 0,
        createdAt: replyCreatedAt,
      };
    }

    broadcast('workspace-updated', { reason: 'chat-message', timestamp: createdAt });
    return reply.code(201).send({
      id,
      senderId,
      content,
      kind,
      durationSec,
      createdAt,
      reply: agentReply,
    });
  });

  app.delete('/api/v1/chat', async () => {
    await db.execute('DELETE FROM chat_messages');
    broadcast('workspace-updated', { reason: 'chat-cleared', timestamp: new Date().toISOString() });
    return { ok: true };
  });

  app.get('/api/v1/boards', async () => {
    const rows = await db.query<Record<string, unknown>>('SELECT * FROM team_boards');
    return rows.map((b) => ({
      id: b.id,
      name: b.name,
      subtitle: b.subtitle,
      memberIds: parseJson<string[]>(b.member_ids, []),
      accentStyle: b.accent_style,
    }));
  });

  app.post('/api/v1/boards', async (req, reply) => {
    const body = asBody(req.body);
    const id = newId('board');
    const name = String(body.name ?? 'New Board');
    const subtitle = String(body.subtitle ?? 'Team members');
    const memberIds = Array.isArray(body.memberIds) ? body.memberIds : [await resolveDefaultMemberId(db)];
    const accentStyle = String(body.accentStyle ?? 'lime');
    await db.execute(
      `INSERT INTO team_boards (id, name, subtitle, member_ids, accent_style) VALUES (?, ?, ?, ?, ?)`,
      [id, name, subtitle, JSON.stringify(memberIds), accentStyle]
    );
    return reply.code(201).send({ id, name, subtitle, memberIds, accentStyle });
  });

  app.post('/api/v1/members', async (req, reply) => {
    const body = asBody(req.body);
    const id = newId('mem');
    const name = String(body.name ?? 'New Member');
    const role = String(body.role ?? 'Product Engineer');
    const kind = body.kind === 'agent' ? 'agent' : 'human';
    const status = String(body.status ?? 'online');
    const initials = name
      .split(' ')
      .filter(Boolean)
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'NM';
    const accentColor = String(body.accentColor ?? '#a3e635');
    const defaultTier = body.defaultTier ? String(body.defaultTier) : null;
    await db.execute(
      `INSERT INTO members (id, name, role, kind, status, avatar_initials, accent_color, default_tier)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, name, role, kind, status, initials, accentColor, defaultTier]
    );
    return reply.code(201).send({
      id,
      name,
      role,
      kind,
      status,
      avatarInitials: initials,
      accentColor,
      defaultTier: defaultTier ?? undefined,
    });
  });

  app.post('/api/v1/telemetry/events', async (req, reply) => {
    const body = asBody(req.body);
    const id = newId('tok');
    const createdAt = new Date().toISOString();
    const inputTokens = Math.max(0, finiteNumber(body.inputTokens, 0));
    const outputTokens = Math.max(0, finiteNumber(body.outputTokens, 0));
    const cachedTokens = Math.max(0, finiteNumber(body.cachedTokens, 0));
    const model = String(body.model ?? 'gemini-3.0-flash');
    const projectId = body.projectId ? String(body.projectId) : await resolveDefaultProjectId(db);
    const memberId = body.memberId ? String(body.memberId) : await resolveDefaultMemberId(db);

    const command = String(body.command ?? '/implement-ca-agent');
    const rawTier = typeof body.tier === 'string' ? body.tier.trim().toLowerCase() : '';
    const cmdKey = command.trim().split(/\s+/)[0].toLowerCase();
    const fullCmds = new Set([
      '/plan-ca-agent',
      '/tdd-ca-agent',
      '/security-audit-ca-agent',
      '/verify-ca-agent',
      '/release-check-ca-agent',
      '/errorlogs-ca-agent',
      '/review-ca-agent',
      '/change-request-ca-agent',
    ]);
    const leanCmds = new Set([
      '/activate-ca-agent',
      '/dashboard-ca-agent',
      '/run-ca-agent',
      '/gitlogs-ca-agent',
      '/spec-check-ca-agent',
      '/handoff-ca-agent',
    ]);
    const tier =
      rawTier === 'lean' || rawTier === 'standard' || rawTier === 'full'
        ? rawTier
        : fullCmds.has(cmdKey)
          ? 'full'
          : leanCmds.has(cmdKey)
            ? 'lean'
            : 'standard';

    const settings = await getSettings(db);
    const pricingList = Array.isArray(settings.modelPricing) ? (settings.modelPricing as ModelPricingRule[]) : [];
    const rule = pricingList.find((m) => m.model === model);
    const costUsd = calculateTokenCostUsd(inputTokens, outputTokens, cachedTokens, rule);

    await db.execute(
      `INSERT INTO token_events (id, project_id, task_id, member_id, model, tier, command, input_tokens, output_tokens, cached_tokens, cost_usd, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        projectId,
        body.taskId ? String(body.taskId) : null,
        memberId,
        model,
        tier,
        command,
        inputTokens,
        outputTokens,
        cachedTokens,
        costUsd,
        createdAt,
      ]
    );
    writeLog('server.log', `Telemetry event ${id} (${model}, ${tier}) cost=$${costUsd}`);
    broadcast('workspace-updated', { reason: 'telemetry-event', timestamp: createdAt });
    return reply.code(201).send({ id, projectId, memberId, ...body, tier, command, costUsd, createdAt });
  });

  app.put('/api/v1/settings', async (req, reply) => {
    const incoming = asBody(req.body);
    const current = await getSettings(db);
    const merged = {
      ...DEFAULT_SETTINGS,
      ...current,
      ...incoming,
      modelPricing: Array.isArray(incoming.modelPricing)
        ? incoming.modelPricing
        : Array.isArray(current.modelPricing)
          ? current.modelPricing
          : DEFAULT_SETTINGS.modelPricing,
    };
    if (typeof incoming.workspaceRoot === 'string' && incoming.workspaceRoot.trim()) {
      const candidate = path.resolve(incoming.workspaceRoot.trim());
      if (!fs.existsSync(candidate) || !fs.statSync(candidate).isDirectory()) {
        return reply.code(400).send({ error: 'workspaceRoot must be an existing directory' });
      }
      merged.workspaceRoot = candidate;
    }
    await db.execute('UPDATE settings SET payload = ? WHERE id = ?', [JSON.stringify(merged), 'default']);
    const root = resolveWorkspaceRoot(typeof merged.workspaceRoot === 'string' ? merged.workspaceRoot : undefined);
    await syncWorkspaceToDb(db, root);
    await attachWatcher();
    broadcast('workspace-updated', { reason: 'settings-updated', timestamp: new Date().toISOString() });
    writeLog('server.log', 'Workspace settings updated');
    return merged;
  });

  app.post('/api/v1/settings/test-db', async (req, reply) => {
    const body = asBody(req.body) as { dbProvider?: DbProvider; databaseUrl?: string };
    const provider: DbProvider = body.dbProvider === 'postgres' ? 'postgres' : 'sqlite';
    const url = typeof body.databaseUrl === 'string' ? body.databaseUrl.trim() : ':memory:';

    if (provider === 'postgres' && url && !/^postgres(ql)?:\/\//i.test(url)) {
      return reply.code(400).send({ ok: false, provider, latencyMs: 0, message: 'Invalid PostgreSQL connection URL' });
    }
    if (provider === 'sqlite' && url && url !== ':memory:' && url.includes('..')) {
      return reply.code(400).send({ ok: false, provider, latencyMs: 0, message: 'Invalid SQLite database path' });
    }

    if (provider === db.provider && !body.databaseUrl) {
      const ping = await db.ping();
      return { ok: ping.ok, provider, latencyMs: ping.latencyMs };
    }

    let tempAdapter: DbAdapter | null = null;
    try {
      tempAdapter =
        provider === 'postgres'
          ? new PostgresAdapter(url)
          : new SqliteAdapter(url.replace(/^file:/, '') || ':memory:');
      const ping = await tempAdapter.ping();
      return { ok: ping.ok, provider, latencyMs: ping.latencyMs };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Connection failed';
      writeLog('error.log', `DB test failed (${provider}): ${message}`);
      return { ok: false, provider, latencyMs: 0, message };
    } finally {
      if (tempAdapter) await tempAdapter.close().catch(() => {});
    }
  });
}
