import { FastifyInstance } from 'fastify';
import { queueDashboardRequest, syncTaskToDocs } from '../services/agentBridge.js';
import { writeLog } from '../services/logger.js';
import { resolveWorkspaceRoot } from '../services/workspaceScanner.js';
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

export function registerProjectsRoutes(app: FastifyInstance, { db, broadcast }: RouteContext): void {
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
}
