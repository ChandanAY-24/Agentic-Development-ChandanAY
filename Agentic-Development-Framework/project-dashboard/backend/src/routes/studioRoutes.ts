import fs from 'node:fs';
import path from 'node:path';
import { FastifyInstance } from 'fastify';
import { DbAdapter, DbProvider } from '../db/adapter.js';
import { PostgresAdapter } from '../db/postgresAdapter.js';
import { DEFAULT_SETTINGS } from '../db/seed.js';
import { SqliteAdapter } from '../db/sqliteAdapter.js';
import { writeLog } from '../services/logger.js';
import { sanitizeUrl } from '../services/meetingProviders.js';
import { calculateTokenCostUsd, ModelPricingRule } from '../services/telemetryService.js';
import { resolveWorkspaceRoot } from '../services/workspaceScanner.js';
import { syncWorkspaceToDb } from '../services/workspaceSync.js';
import {
  asBody,
  finiteNumber,
  getSettings,
  newId,
  parseJson,
  resolveDefaultMemberId,
  resolveDefaultProjectId,
  RouteContext,
} from './helpers.js';

export function registerStudioRoutes(app: FastifyInstance, { db, broadcast, attachWatcher }: RouteContext): void {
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
