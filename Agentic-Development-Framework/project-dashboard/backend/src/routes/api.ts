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
  getMeetingProviderStatuses,
  normalizeMeetingInput,
  parseProvider,
  provisionMeetingLink,
  sanitizeUrl,
} from '../services/meetingProviders.js';
import {
  dispatchToLocalAgentCli,
  InboxStatus,
  queueDashboardRequest,
  readDashboardInbox,
  syncTaskToDocs,
  updateInboxStatus,
} from '../services/agentBridge.js';
import {
  ChatEnginePreference,
  getAvailableProviders,
  IntentGatePayload,
  orchestrateChatMessage,
} from '../services/chatOrchestrator.js';
import { getRemoteOriginUrl } from '../services/contextGraph.js';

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

async function getSettings(db: DbAdapter): Promise<
  typeof DEFAULT_SETTINGS & {
    chatEngineMode?: ChatEnginePreference;
    chatLlmProvider?: string;
    chatLlmModel?: string;
    chatContextBudget?: number;
  }
> {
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

function mapMeetingRow(m: Record<string, unknown>) {
  return {
    id: String(m.id ?? ''),
    projectId: String(m.project_id ?? ''),
    title: String(m.title ?? ''),
    scheduledAt: String(m.scheduled_at ?? ''),
    durationMin: Number(m.duration_min),
    status: String(m.status ?? 'upcoming'),
    agenda: String(m.agenda ?? ''),
    attendeeIds: parseJson<string[]>(m.attendee_ids, []),
    sessionTokens: Number(m.session_tokens),
    actionItems: parseJson<string[]>(m.action_items, []),
    completedActionItems: parseJson<number[]>(m.completed_action_items, []),
    provider: parseProvider(m.provider),
    meetingUrl: String(m.meeting_url ?? ''),
    externalMeetingId: String(m.external_meeting_id ?? ''),
    passcode: String(m.passcode ?? ''),
    locationLabel: String(m.location_label ?? 'Video call'),
    recordingUrl: String(m.recording_url ?? ''),
    embeddable: Boolean(m.embeddable),
    presentationMode: Boolean(m.presentation_mode),
  };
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
    meetings: meetings.map(mapMeetingRow),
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
      threadId: c.thread_id ? String(c.thread_id) : 'main',
      targetAgent: c.target_agent ? String(c.target_agent) : undefined,
      mode: c.mode ? String(c.mode) : 'deterministic',
      citations: c.citations_json ? parseJson(c.citations_json, []) : [],
      intentGate: c.intent_gate_json ? parseJson(c.intent_gate_json, undefined) : undefined,
      tokensUsed: Number(c.tokens_used ?? 0),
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
      projectTopic: activeScan.projectTopic,
      features: activeScan.features,
      commands: activeScan.commands,
      decisions: activeScan.decisions,
      adrs: activeScan.adrs,
      changeRequests: activeScan.changeRequests,
      approvals: activeScan.approvals,
      trackers: activeScan.trackers,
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

  app.delete('/api/v1/projects/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    if (id === 'proj-workspace') {
      return reply.code(400).send({ error: 'Cannot delete primary synced workspace project' });
    }
    const existing = await db.query<{ id: string }>('SELECT id FROM projects WHERE id = ?', [id]);
    if (!existing[0]) return reply.code(404).send({ error: 'Project not found' });
    await db.execute('DELETE FROM tasks WHERE project_id = ?', [id]);
    await db.execute('DELETE FROM project_updates WHERE project_id = ?', [id]);
    await db.execute('DELETE FROM projects WHERE id = ?', [id]);
    broadcast('workspace-updated', { reason: 'project-deleted', timestamp: new Date().toISOString() });
    return { ok: true, id };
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

  app.delete('/api/v1/tasks/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const existing = await db.query<{ id: string }>('SELECT id FROM tasks WHERE id = ?', [id]);
    if (!existing[0]) return reply.code(404).send({ error: 'Task not found' });
    await db.execute('DELETE FROM tasks WHERE id = ?', [id]);
    broadcast('workspace-updated', { reason: 'task-deleted', timestamp: new Date().toISOString() });
    return { ok: true, id };
  });

  app.get('/api/v1/meetings/providers', async () => {
    const settings = await getSettings(db);
    return {
      meetingsEnabled: Boolean(settings.meetingsEnabled),
      customMeetBaseUrl: String(settings.customMeetBaseUrl ?? ''),
      providers: getMeetingProviderStatuses(
        typeof settings.customMeetBaseUrl === 'string' ? settings.customMeetBaseUrl : undefined
      ),
    };
  });

  app.post('/api/v1/meetings', async (req, reply) => {
    const settings = await getSettings(db);
    if (!settings.meetingsEnabled) {
      return reply.code(403).send({ error: 'Meeting features are disabled. Enable them in Meetings or Settings.' });
    }
    const body = asBody(req.body);
    const id = newId('meet');
    const projectId = body.projectId ? String(body.projectId) : await resolveDefaultProjectId(db);
    const title = String(body.title ?? '');
    const scheduledAt = String(body.scheduledAt ?? new Date().toISOString());
    const durationMin = finiteNumber(body.durationMin, 30);

    let normalized;
    try {
      normalized = normalizeMeetingInput({
        provider: body.provider,
        meetingUrl: body.meetingUrl,
        externalMeetingId: body.externalMeetingId,
        passcode: body.passcode,
        locationLabel: body.locationLabel,
        recordingUrl: body.recordingUrl,
        embeddable: body.embeddable,
        presentationMode: body.presentationMode,
      });
    } catch (err) {
      return reply.code(400).send({ error: err instanceof Error ? err.message : 'Invalid meeting input' });
    }

    if (body.autoProvision === true && !normalized.meetingUrl) {
      try {
        const provisioned = await provisionMeetingLink({
          provider: normalized.provider,
          title,
          scheduledAt,
          durationMin,
          customMeetBaseUrl: typeof settings.customMeetBaseUrl === 'string' ? settings.customMeetBaseUrl : undefined,
          presentationMode: normalized.presentationMode,
        });
        normalized = {
          ...normalized,
          ...provisioned,
        };
      } catch (err) {
        return reply.code(400).send({ error: err instanceof Error ? err.message : 'Meeting provisioning failed' });
      }
    }

    await db.execute(
      `INSERT INTO meetings (
         id, project_id, title, scheduled_at, duration_min, status, agenda, attendee_ids, session_tokens, action_items,
         provider, meeting_url, external_meeting_id, passcode, location_label, recording_url, embeddable, presentation_mode
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        projectId,
        title,
        scheduledAt,
        durationMin,
        String(body.status ?? 'upcoming'),
        String(body.agenda ?? ''),
        JSON.stringify(Array.isArray(body.attendeeIds) ? body.attendeeIds : []),
        finiteNumber(body.sessionTokens, 0),
        JSON.stringify(Array.isArray(body.actionItems) ? body.actionItems : []),
        normalized.provider,
        normalized.meetingUrl,
        normalized.externalMeetingId,
        normalized.passcode,
        normalized.locationLabel,
        normalized.recordingUrl,
        db.provider === 'postgres' ? normalized.embeddable : normalized.embeddable ? 1 : 0,
        db.provider === 'postgres' ? normalized.presentationMode : normalized.presentationMode ? 1 : 0,
      ]
    );
    const rows = await db.query<Record<string, unknown>>('SELECT * FROM meetings WHERE id = ?', [id]);
    return reply.code(201).send(rows[0] ? mapMeetingRow(rows[0]) : { id, projectId, ...body, ...normalized });
  });

  app.post('/api/v1/meetings/:id/provision', async (req, reply) => {
    const settings = await getSettings(db);
    if (!settings.meetingsEnabled) {
      return reply.code(403).send({ error: 'Meeting features are disabled. Enable them in Meetings or Settings.' });
    }
    const { id } = req.params as { id: string };
    const rows = await db.query<Record<string, unknown>>('SELECT * FROM meetings WHERE id = ?', [id]);
    if (!rows[0]) return reply.code(404).send({ error: 'Meeting not found' });
    const existing = mapMeetingRow(rows[0]);
    const body = asBody(req.body);
    const provider = body.provider ? parseProvider(body.provider) : existing.provider;
    const presentationMode =
      body.presentationMode !== undefined ? Boolean(body.presentationMode) : existing.presentationMode;

    try {
      const provisioned = await provisionMeetingLink({
        provider,
        title: existing.title,
        scheduledAt: existing.scheduledAt,
        durationMin: existing.durationMin,
        customMeetBaseUrl: typeof settings.customMeetBaseUrl === 'string' ? settings.customMeetBaseUrl : undefined,
        presentationMode,
      });
      await db.execute(
        `UPDATE meetings
         SET provider = ?, meeting_url = ?, external_meeting_id = ?, passcode = ?, location_label = ?, embeddable = ?, presentation_mode = ?
         WHERE id = ?`,
        [
          provisioned.provider,
          provisioned.meetingUrl,
          provisioned.externalMeetingId,
          provisioned.passcode,
          provisioned.locationLabel,
          db.provider === 'postgres' ? provisioned.embeddable : provisioned.embeddable ? 1 : 0,
          db.provider === 'postgres' ? presentationMode : presentationMode ? 1 : 0,
          id,
        ]
      );
      const updated = await db.query<Record<string, unknown>>('SELECT * FROM meetings WHERE id = ?', [id]);
      return mapMeetingRow(updated[0]);
    } catch (err) {
      return reply.code(400).send({ error: err instanceof Error ? err.message : 'Provisioning failed' });
    }
  });

  app.patch('/api/v1/meetings/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const body = asBody(req.body) as {
      status?: string;
      actionItems?: string[];
      completedActionItems?: number[];
      provider?: string;
      meetingUrl?: string;
      externalMeetingId?: string;
      passcode?: string;
      locationLabel?: string;
      recordingUrl?: string;
      embeddable?: boolean;
      presentationMode?: boolean;
    };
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
    if (
      body.provider !== undefined ||
      body.meetingUrl !== undefined ||
      body.externalMeetingId !== undefined ||
      body.passcode !== undefined ||
      body.locationLabel !== undefined ||
      body.recordingUrl !== undefined ||
      body.embeddable !== undefined ||
      body.presentationMode !== undefined
    ) {
      const existingRows = await db.query<Record<string, unknown>>('SELECT * FROM meetings WHERE id = ?', [id]);
      if (!existingRows[0]) return reply.code(404).send({ error: 'Meeting not found' });
      const cur = mapMeetingRow(existingRows[0]);
      let normalized;
      try {
        normalized = normalizeMeetingInput({
          provider: body.provider ?? cur.provider,
          meetingUrl: body.meetingUrl ?? cur.meetingUrl,
          externalMeetingId: body.externalMeetingId ?? cur.externalMeetingId,
          passcode: body.passcode ?? cur.passcode,
          locationLabel: body.locationLabel ?? cur.locationLabel,
          recordingUrl: body.recordingUrl ?? cur.recordingUrl,
          embeddable: body.embeddable ?? cur.embeddable,
          presentationMode: body.presentationMode ?? cur.presentationMode,
        });
      } catch (err) {
        return reply.code(400).send({ error: err instanceof Error ? err.message : 'Invalid meeting input' });
      }
      sets.push(
        'provider = ?',
        'meeting_url = ?',
        'external_meeting_id = ?',
        'passcode = ?',
        'location_label = ?',
        'recording_url = ?',
        'embeddable = ?',
        'presentation_mode = ?'
      );
      params.push(
        normalized.provider,
        normalized.meetingUrl,
        normalized.externalMeetingId,
        normalized.passcode,
        normalized.locationLabel,
        normalized.recordingUrl,
        db.provider === 'postgres' ? normalized.embeddable : normalized.embeddable ? 1 : 0,
        db.provider === 'postgres' ? normalized.presentationMode : normalized.presentationMode ? 1 : 0
      );
    }
    if (sets.length === 0) return reply.code(400).send({ error: 'No meeting fields provided' });
    params.push(id);
    await db.execute(`UPDATE meetings SET ${sets.join(', ')} WHERE id = ?`, params);
    const rows = await db.query<Record<string, unknown>>('SELECT * FROM meetings WHERE id = ?', [id]);
    if (!rows[0]) return reply.code(404).send({ error: 'Meeting not found' });
    return mapMeetingRow(rows[0]);
  });

  app.delete('/api/v1/meetings/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const existing = await db.query<{ id: string }>('SELECT id FROM meetings WHERE id = ?', [id]);
    if (!existing[0]) return reply.code(404).send({ error: 'Meeting not found' });
    await db.execute('DELETE FROM meetings WHERE id = ?', [id]);
    broadcast('workspace-updated', { reason: 'meeting-deleted', timestamp: new Date().toISOString() });
    return { ok: true, id };
  });

  app.get('/api/v1/chat', async (req) => {
    const query = req.query as { threadId?: string };
    const rows = query.threadId
      ? await db.query<Record<string, unknown>>(
          'SELECT * FROM chat_messages WHERE thread_id = ? ORDER BY created_at ASC',
          [query.threadId]
        )
      : await db.query<Record<string, unknown>>('SELECT * FROM chat_messages ORDER BY created_at ASC');
    return rows.map((c) => ({
      id: c.id,
      senderId: c.sender_id,
      content: c.content,
      kind: c.kind,
      durationSec: Number(c.duration_sec ?? 0),
      threadId: c.thread_id ? String(c.thread_id) : 'main',
      targetAgent: c.target_agent ? String(c.target_agent) : undefined,
      mode: c.mode ? String(c.mode) : 'deterministic',
      citations: c.citations_json ? parseJson(c.citations_json, []) : [],
      intentGate: c.intent_gate_json ? parseJson(c.intent_gate_json, undefined) : undefined,
      tokensUsed: Number(c.tokens_used ?? 0),
      createdAt: c.created_at,
    }));
  });

  app.get('/api/v1/chat/context', async (req) => {
    const query = req.query as { projectRoot?: string };
    const settings = await getSettings(db);
    const root = resolveWorkspaceRoot(query.projectRoot || settings.workspaceRoot);
    const scan = scanWorkspace(root);
    const pendingInboxCount = scan.inbox.filter((i) => i.status !== 'DONE').length;
    const isSddVibe =
      fs.existsSync(path.join(root, 'docs', 'spec.md')) ||
      fs.existsSync(path.join(root, '.agents'));
    return {
      projectName: scan.projectName,
      projectRoot: scan.workspaceRoot,
      branch: scan.gitBranch,
      specStatus: scan.specStatus,
      dirtyCount: scan.gitDirtyCount,
      pendingInboxCount,
      featuresCount: scan.features.length,
      isSddVibe,
      remoteOriginUrl: getRemoteOriginUrl(scan.workspaceRoot),
      engineMode: (settings.chatEngineMode as ChatEnginePreference) ?? 'hybrid',
      availableProviders: getAvailableProviders(),
    };
  });

  app.get('/api/v1/workspace/file', async (req, reply) => {
    const query = req.query as { path?: string; line?: string; projectRoot?: string };
    const relPath = String(query.path ?? '').trim();
    if (!relPath) return reply.code(400).send({ error: 'path is required' });
    const settings = await getSettings(db);
    const root = path.resolve(resolveWorkspaceRoot(query.projectRoot || settings.workspaceRoot));
    const target = path.resolve(root, relPath);
    if (!target.startsWith(root) || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
      return reply.code(404).send({ error: 'File not found in workspace' });
    }
    const lines = fs.readFileSync(target, 'utf8').split(/\r?\n/);
    const focusLine = Math.max(1, Number(query.line ?? 1) || 1);
    const startLine = Math.max(1, focusLine - 25);
    const endLine = Math.min(lines.length, startLine + 119);
    return {
      path: path.relative(root, target).replace(/\\/g, '/'),
      focusLine,
      startLine,
      endLine,
      totalLines: lines.length,
      content: lines.slice(startLine - 1, endLine).join('\n'),
    };
  });

  app.post('/api/v1/chat', async (req, reply) => {
    const body = asBody(req.body);
    const id = newId('chat');
    const createdAt = new Date().toISOString();
    const senderId = body.senderId ? String(body.senderId) : await resolveDefaultMemberId(db);
    const content = String(body.content ?? '').trim();
    const kind = String(body.kind ?? 'text');
    const durationSec = finiteNumber(body.durationSec, 0);
    const threadId = body.threadId ? String(body.threadId) : 'main';

    await db.execute(
      `INSERT INTO chat_messages (id, sender_id, content, kind, duration_sec, thread_id, mode, tokens_used, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, senderId, content, kind, durationSec, threadId, 'deterministic', 0, createdAt]
    );

    let agentReply: Record<string, unknown> | null = null;
    if (kind === 'text' && content.length > 0) {
      const settings = await getSettings(db);
      const targetRoot = resolveWorkspaceRoot(
        typeof body.projectRoot === 'string' && body.projectRoot.trim()
          ? body.projectRoot
          : settings.workspaceRoot
      );
      const orchestrated = await orchestrateChatMessage({
        db,
        projectRoot: targetRoot,
        senderId,
        content,
        threadId,
        enginePreference:
          (body.engineMode as ChatEnginePreference | undefined) ??
          (settings.chatEngineMode as ChatEnginePreference | undefined) ??
          'hybrid',
        llmProvider: settings.chatLlmProvider as 'gemini' | 'openai' | 'anthropic' | 'ollama' | undefined,
        llmModel: typeof settings.chatLlmModel === 'string' ? settings.chatLlmModel : undefined,
        includeLogs: body.includeLogs !== false,
        contextBudget: finiteNumber(settings.chatContextBudget, 8000),
      });

      const replyId = newId('chat-agent');
      const replyCreatedAt = new Date().toISOString();
      await db.execute(
        `INSERT INTO chat_messages (id, sender_id, content, kind, duration_sec, thread_id, target_agent, mode, citations_json, intent_gate_json, tokens_used, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          replyId,
          orchestrated.senderId,
          orchestrated.content,
          orchestrated.kind,
          0,
          threadId,
          orchestrated.targetAgent,
          orchestrated.mode,
          JSON.stringify(orchestrated.citations),
          orchestrated.intentGate ? JSON.stringify(orchestrated.intentGate) : null,
          orchestrated.tokensUsed,
          replyCreatedAt,
        ]
      );

      if (orchestrated.tokensUsed > 0) {
        const projectId = await resolveDefaultProjectId(db);
        await db.execute(
          `INSERT INTO token_events (id, project_id, task_id, member_id, model, tier, command, input_tokens, output_tokens, cached_tokens, cost_usd, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            newId('tok'),
            projectId,
            null,
            orchestrated.senderId,
            String(settings.chatLlmModel || 'chat-llm'),
            'standard',
            `/chat @${orchestrated.targetAgent}`,
            Math.floor(orchestrated.tokensUsed * 0.7),
            Math.ceil(orchestrated.tokensUsed * 0.3),
            0,
            0,
            replyCreatedAt,
          ]
        );
      }

      agentReply = {
        id: replyId,
        senderId: orchestrated.senderId,
        content: orchestrated.content,
        kind: orchestrated.kind,
        durationSec: 0,
        threadId,
        targetAgent: orchestrated.targetAgent,
        mode: orchestrated.mode,
        citations: orchestrated.citations,
        intentGate: orchestrated.intentGate,
        tokensUsed: orchestrated.tokensUsed,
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
      threadId,
      createdAt,
      reply: agentReply,
    });
  });

  app.post('/api/v1/chat/intent-confirm', async (req, reply) => {
    const body = asBody(req.body);
    const messageId = String(body.messageId ?? '').trim();
    const optionId = String(body.optionId ?? '').trim();
    if (!messageId || !optionId) {
      return reply.code(400).send({ error: 'messageId and optionId are required' });
    }
    const rows = await db.query<Record<string, unknown>>('SELECT * FROM chat_messages WHERE id = ?', [messageId]);
    const row = rows[0];
    if (!row) return reply.code(404).send({ error: 'Chat message not found' });

    const gate = parseJson<IntentGatePayload | null>(row.intent_gate_json, null);
    if (!gate) return reply.code(400).send({ error: 'Message does not contain an intent gate' });

    const selected = gate.options.find((o) => o.id === optionId) ?? gate.options[0];
    const updatedGate: IntentGatePayload = {
      ...gate,
      status: 'confirmed',
      selectedOptionId: selected?.id ?? optionId,
    };
    await db.execute('UPDATE chat_messages SET intent_gate_json = ? WHERE id = ?', [
      JSON.stringify(updatedGate),
      messageId,
    ]);

    const settings = await getSettings(db);
    const root = resolveWorkspaceRoot(
      typeof body.projectRoot === 'string' && body.projectRoot.trim()
        ? body.projectRoot
        : settings.workspaceRoot
    );
    const scan = scanWorkspace(root);
    const instruction = `[${selected?.label ?? optionId}] ${gate.originalInstruction}`;
    const inboxItem = queueDashboardRequest(root, {
      kind: 'feature',
      target: scan.projectName,
      instruction,
    });
    const cliTriggered = dispatchToLocalAgentCli(root, instruction);

    const confirmId = newId('chat-agent');
    const confirmAt = new Date().toISOString();
    const confirmText = inboxItem
      ? `Confirmed **${selected?.label ?? optionId}** — queued **${inboxItem.id}** in [docs/dashboard-inbox.md](/api/v1/workspace/file?path=docs%2Fdashboard-inbox.md)${cliTriggered ? ' & dispatched to `AGENT_CLI_CMD`' : ''}.`
      : `Confirmed **${selected?.label ?? optionId}** for "${gate.originalInstruction}".`;

    await db.execute(
      `INSERT INTO chat_messages (id, sender_id, content, kind, duration_sec, thread_id, target_agent, mode, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [confirmId, 'mem-agent-sdd', confirmText, 'text', 0, String(row.thread_id ?? 'main'), 'sdd', 'deterministic', confirmAt]
    );

    broadcast('workspace-updated', { reason: 'chat-intent-confirmed', timestamp: confirmAt });
    return {
      ok: true,
      intentGate: updatedGate,
      reply: {
        id: confirmId,
        senderId: 'mem-agent-sdd',
        content: confirmText,
        kind: 'text',
        durationSec: 0,
        threadId: String(row.thread_id ?? 'main'),
        targetAgent: 'sdd',
        mode: 'deterministic',
        createdAt: confirmAt,
      },
    };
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
    broadcast('workspace-updated', { reason: 'board-created', timestamp: new Date().toISOString() });
    return reply.code(201).send({ id, name, subtitle, memberIds, accentStyle });
  });

  app.patch('/api/v1/boards/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const body = asBody(req.body);
    const sets: string[] = [];
    const params: unknown[] = [];
    if (body.name !== undefined) { sets.push('name = ?'); params.push(String(body.name)); }
    if (body.subtitle !== undefined) { sets.push('subtitle = ?'); params.push(String(body.subtitle)); }
    if (Array.isArray(body.memberIds)) { sets.push('member_ids = ?'); params.push(JSON.stringify(body.memberIds)); }
    if (body.accentStyle !== undefined) { sets.push('accent_style = ?'); params.push(String(body.accentStyle)); }
    if (sets.length === 0) return reply.code(400).send({ error: 'No board fields provided' });
    params.push(id);
    await db.execute(`UPDATE team_boards SET ${sets.join(', ')} WHERE id = ?`, params);
    const rows = await db.query<Record<string, unknown>>('SELECT * FROM team_boards WHERE id = ?', [id]);
    if (!rows[0]) return reply.code(404).send({ error: 'Board not found' });
    const b = rows[0];
    broadcast('workspace-updated', { reason: 'board-updated', timestamp: new Date().toISOString() });
    return {
      id: b.id,
      name: b.name,
      subtitle: b.subtitle,
      memberIds: parseJson<string[]>(b.member_ids, []),
      accentStyle: b.accent_style,
    };
  });

  app.delete('/api/v1/boards/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const existing = await db.query<{ id: string }>('SELECT id FROM team_boards WHERE id = ?', [id]);
    if (!existing[0]) return reply.code(404).send({ error: 'Board not found' });
    await db.execute('DELETE FROM team_boards WHERE id = ?', [id]);
    broadcast('workspace-updated', { reason: 'board-deleted', timestamp: new Date().toISOString() });
    return { ok: true, id };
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

  app.patch('/api/v1/members/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const body = asBody(req.body);
    const sets: string[] = [];
    const params: unknown[] = [];
    if (body.status !== undefined) { sets.push('status = ?'); params.push(String(body.status)); }
    if (body.role !== undefined) { sets.push('role = ?'); params.push(String(body.role)); }
    if (body.defaultTier !== undefined) { sets.push('default_tier = ?'); params.push(body.defaultTier ? String(body.defaultTier) : null); }
    if (sets.length === 0) return reply.code(400).send({ error: 'No member fields provided' });
    params.push(id);
    await db.execute(`UPDATE members SET ${sets.join(', ')} WHERE id = ?`, params);
    const rows = await db.query<Record<string, unknown>>('SELECT * FROM members WHERE id = ?', [id]);
    if (!rows[0]) return reply.code(404).send({ error: 'Member not found' });
    const m = rows[0];
    broadcast('workspace-updated', { reason: 'member-updated', timestamp: new Date().toISOString() });
    return {
      id: m.id,
      name: m.name,
      role: m.role,
      kind: m.kind,
      status: m.status,
      avatarInitials: m.avatar_initials,
      accentColor: m.accent_color,
      defaultTier: m.default_tier ?? undefined,
    };
  });

  app.delete('/api/v1/members/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    if (id === 'mem-lead') {
      return reply.code(400).send({ error: 'Cannot delete primary workspace developer' });
    }
    const existing = await db.query<{ id: string }>('SELECT id FROM members WHERE id = ?', [id]);
    if (!existing[0]) return reply.code(404).send({ error: 'Member not found' });
    await db.execute('DELETE FROM members WHERE id = ?', [id]);
    broadcast('workspace-updated', { reason: 'member-deleted', timestamp: new Date().toISOString() });
    return { ok: true, id };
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
    if (typeof incoming.customMeetBaseUrl === 'string') {
      const trimmed = incoming.customMeetBaseUrl.trim();
      if (trimmed) {
        try {
          merged.customMeetBaseUrl = sanitizeUrl(trimmed, false);
        } catch (err) {
          return reply.code(400).send({ error: err instanceof Error ? err.message : 'Invalid customMeetBaseUrl' });
        }
      } else {
        merged.customMeetBaseUrl = '';
      }
    }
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
