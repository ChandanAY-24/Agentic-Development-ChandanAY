import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { FastifyInstance } from 'fastify';
import { createDatabase } from '../src/db/database.js';
import { DbAdapter } from '../src/db/adapter.js';
import { buildServer } from '../src/server.js';
import {
  queueDashboardRequest,
  readDashboardInbox,
  syncTaskToDocs,
  updateInboxStatus,
} from '../src/services/agentBridge.js';

describe('project-dashboard API (universal workspace sync)', () => {
  let db: DbAdapter;
  let app: FastifyInstance;
  let tmpWorkspace: string;
  const prevEnvRoot = process.env.SDD_WORKSPACE_ROOT;

  before(async () => {
    process.env.DISABLE_WORKSPACE_WATCHER = '1';
    tmpWorkspace = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-api-test-'));
    const repoRoot = path.resolve(process.cwd(), '../..');
    fs.copyFileSync(path.join(repoRoot, 'AGENTS.md'), path.join(tmpWorkspace, 'AGENTS.md'));
    fs.cpSync(path.join(repoRoot, 'docs'), path.join(tmpWorkspace, 'docs'), { recursive: true });
    fs.cpSync(path.join(repoRoot, '.agents'), path.join(tmpWorkspace, '.agents'), { recursive: true });
    process.env.SDD_WORKSPACE_ROOT = tmpWorkspace;
    db = await createDatabase({ provider: 'sqlite', databaseUrl: ':memory:' });
    app = await buildServer(db);
  });

  after(async () => {
    await app.close();
    await db.close();
    if (prevEnvRoot === undefined) delete process.env.SDD_WORKSPACE_ROOT;
    else process.env.SDD_WORKSPACE_ROOT = prevEnvRoot;
    fs.rmSync(tmpWorkspace, { recursive: true, force: true });
  });

  it('GET /api/v1/health reports sqlite provider', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v1/health' });
    assert.equal(res.statusCode, 200);
    const body = res.json();
    assert.equal(body.ok, true);
    assert.equal(body.dbProvider, 'sqlite');
  });

  it('GET /api/v1/bootstrap returns live SDD-Vibe-Framework project and workspaceContext', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v1/bootstrap' });
    assert.equal(res.statusCode, 200);
    const body = res.json();
    assert.ok(body.projects.length >= 1);
    assert.equal(body.projects[0].id, 'proj-workspace');
    assert.ok(body.workspaceContext);
    assert.ok(Array.isArray(body.workspaceContext.commands));
    assert.ok(body.workspaceContext.commands.length >= 1);
    assert.ok(Array.isArray(body.workspaceContext.features));
  });

  it('POST /api/v1/workspace/sync re-scans workspace on demand', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/v1/workspace/sync' });
    assert.equal(res.statusCode, 200);
    const body = res.json();
    assert.ok(body.workspaceContext.lastSyncedAt);
  });

  it('POST /api/v1/projects/:id/updates persists developer project update', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/projects/proj-workspace/updates',
      payload: {
        authorId: 'mem-lead',
        updateType: 'commit',
        summary: 'Added universal workspace sync tests',
        commitRef: 'test-ref-1',
      },
    });
    assert.equal(res.statusCode, 201);
    const created = res.json();
    assert.equal(created.projectId, 'proj-workspace');
    assert.equal(created.commitRef, 'test-ref-1');
  });

  it('POST /api/v1/tasks and PATCH /api/v1/tasks/:id persist Kanban status', async () => {
    const createRes = await app.inject({
      method: 'POST',
      url: '/api/v1/tasks',
      payload: {
        projectId: 'proj-workspace',
        title: 'Verify live SDD spec sync',
        status: 'backlog',
        priority: 'high',
      },
    });
    assert.equal(createRes.statusCode, 201);
    const taskId = createRes.json().id;

    const patchRes = await app.inject({
      method: 'PATCH',
      url: `/api/v1/tasks/${taskId}`,
      payload: { status: 'done' },
    });
    assert.equal(patchRes.statusCode, 200);
    assert.equal(patchRes.json().status, 'done');
  });

  it('POST /api/v1/telemetry/events calculates cost and persists event', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/telemetry/events',
      payload: {
        projectId: 'proj-workspace',
        memberId: 'mem-agent-sdd',
        model: 'gemini-2.5-flash-lite',
        tier: 'lean',
        command: '/testing-ca-agent',
        inputTokens: 10000,
        outputTokens: 2000,
        cachedTokens: 4000,
      },
    });
    assert.equal(res.statusCode, 201);
    const body = res.json();
    assert.equal(body.tier, 'lean');
    assert.ok(body.costUsd > 0);

    const autoPlan = await app.inject({
      method: 'POST',
      url: '/api/v1/telemetry/events',
      payload: {
        model: 'deepseek-r1',
        command: '/plan-ca-agent',
        inputTokens: 5000,
        outputTokens: 1000,
      },
    });
    assert.equal(autoPlan.statusCode, 201);
    assert.equal(autoPlan.json().tier, 'full');

    const autoDash = await app.inject({
      method: 'POST',
      url: '/api/v1/telemetry/events',
      payload: {
        model: 'qwen2.5-coder-32b',
        tier: 'auto',
        command: '/dashboard-ca-agent',
        inputTokens: 2000,
        outputTokens: 500,
      },
    });
    assert.equal(autoDash.statusCode, 201);
    assert.equal(autoDash.json().tier, 'lean');
  });

  it('PATCH /api/v1/projects/:id updates project status and progress', async () => {
    const res = await app.inject({
      method: 'PATCH',
      url: '/api/v1/projects/proj-workspace',
      payload: { status: 'paused', progress: 82 },
    });
    assert.equal(res.statusCode, 200);
    assert.equal(res.json().status, 'paused');
    assert.equal(res.json().progress, 82);
  });

  it('POST /api/v1/chat, /api/v1/boards, and /api/v1/members persist studio items', async () => {
    const chatRes = await app.inject({
      method: 'POST',
      url: '/api/v1/chat',
      payload: { senderId: 'mem-lead', content: '/status', kind: 'text' },
    });
    assert.equal(chatRes.statusCode, 201);
    const chatBody = chatRes.json();
    assert.ok(chatBody.reply);
    assert.equal(chatBody.reply.senderId, 'mem-agent-sdd');
    assert.ok(chatBody.reply.content.includes('branch'));

    const delRes = await app.inject({ method: 'DELETE', url: '/api/v1/chat' });
    assert.equal(delRes.statusCode, 200);
    assert.equal(delRes.json().ok, true);

    const boardRes = await app.inject({
      method: 'POST',
      url: '/api/v1/boards',
      payload: { name: 'QA Squad', subtitle: 'Testing', memberIds: ['mem-lead'] },
    });
    assert.equal(boardRes.statusCode, 201);

    const memberRes = await app.inject({
      method: 'POST',
      url: '/api/v1/members',
      payload: { name: 'Nadia Kim', role: 'Staff Engineer', kind: 'human' },
    });
    assert.equal(memberRes.statusCode, 201);
    assert.equal(memberRes.json().avatarInitials, 'NK');
  });

  it('agentBridge queues, updates inbox status, and syncs tasks to docs in temp workspace', () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-bridge-'));
    try {
      fs.mkdirSync(path.join(tmpRoot, 'docs'), { recursive: true });
      fs.writeFileSync(path.join(tmpRoot, 'docs', 'task.md'), '# Task\n', 'utf8');

      const item = queueDashboardRequest(tmpRoot, {
        kind: 'feature',
        target: 'demo',
        instruction: 'Add OAuth login endpoint',
      });
      assert.ok(item);
      assert.equal(item.id, 'REQ-001');
      assert.equal(item.status, 'PENDING');

      const pending = readDashboardInbox(tmpRoot);
      assert.equal(pending.length, 1);

      const updated = updateInboxStatus(tmpRoot, 'REQ-001', 'DONE');
      assert.equal(updated?.status, 'DONE');

      syncTaskToDocs(tmpRoot, { id: 'TASK-99', title: 'Test bridge', status: 'done', priority: 'high' });
      const taskMd = fs.readFileSync(path.join(tmpRoot, 'docs', 'task.md'), 'utf8');
      assert.ok(taskMd.includes('TASK-99'));
      assert.ok(taskMd.includes('[x]'));
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it('returns 404 for updates on unknown project, validates settings, and persists meeting completedActionItems', async () => {
    const missingUpd = await app.inject({
      method: 'POST',
      url: '/api/v1/projects/proj-does-not-exist/updates',
      payload: { summary: 'Orphan update' },
    });
    assert.equal(missingUpd.statusCode, 404);

    const badSettings = await app.inject({
      method: 'PUT',
      url: '/api/v1/settings',
      payload: { workspaceRoot: 'Z:\\path\\that\\does\\not\\exist\\anywhere' },
    });
    assert.equal(badSettings.statusCode, 400);

    const okSettings = await app.inject({
      method: 'PUT',
      url: '/api/v1/settings',
      payload: { dailyTokenBudget: 300000 },
    });
    assert.equal(okSettings.statusCode, 200);
    assert.ok(Array.isArray(okSettings.json().modelPricing));
    assert.ok(okSettings.json().modelPricing.length > 0);

    await app.inject({
      method: 'PUT',
      url: '/api/v1/settings',
      payload: { meetingsEnabled: true },
    });

    const meetRes = await app.inject({
      method: 'POST',
      url: '/api/v1/meetings',
      payload: {
        title: 'Sprint Review',
        actionItems: ['Verify spec', 'Run tests'],
      },
    });
    assert.equal(meetRes.statusCode, 201);
    const meetId = meetRes.json().id;

    const patchMeet = await app.inject({
      method: 'PATCH',
      url: `/api/v1/meetings/${meetId}`,
      payload: { completedActionItems: [0, 1] },
    });
    assert.equal(patchMeet.statusCode, 200);
    assert.deepEqual(patchMeet.json().completedActionItems, [0, 1]);

    const boot = await app.inject({ method: 'GET', url: '/api/v1/bootstrap' });
    const found = boot.json().meetings.find((m: { id: string }) => m.id === meetId);
    assert.deepEqual(found?.completedActionItems, [0, 1]);

    await app.inject({
      method: 'PUT',
      url: '/api/v1/settings',
      payload: { meetingsEnabled: false },
    });
  });

  it('enforces DASHBOARD_API_TOKEN when configured', async () => {
    const prev = process.env.DASHBOARD_API_TOKEN;
    process.env.DASHBOARD_API_TOKEN = 'secret-test-token';
    const authedApp = await buildServer(db);
    try {
      const unauth = await authedApp.inject({ method: 'GET', url: '/api/v1/bootstrap' });
      assert.equal(unauth.statusCode, 401);

      const health = await authedApp.inject({ method: 'GET', url: '/api/v1/health' });
      assert.equal(health.statusCode, 200);

      const authed = await authedApp.inject({
        method: 'GET',
        url: '/api/v1/bootstrap',
        headers: { authorization: 'Bearer secret-test-token' },
      });
      assert.equal(authed.statusCode, 200);
    } finally {
      if (prev === undefined) delete process.env.DASHBOARD_API_TOKEN;
      else process.env.DASHBOARD_API_TOKEN = prev;
      await authedApp.close();
    }
  });

  it('scans 32 *-ca-agent commands with categories and resolves skills via /api/v1/workspace/skills', async () => {
    const bootRes = await app.inject({ method: 'GET', url: '/api/v1/bootstrap' });
    assert.equal(bootRes.statusCode, 200);
    const cmds = bootRes.json().workspaceContext.commands as Array<{ command: string; category: string }>;
    assert.equal(cmds.some((c) => c.command === '/README'), false);
    assert.equal(cmds.length, 32);
    assert.equal(cmds.filter((c) => c.category === 'workflow').length, 18);
    assert.equal(cmds.filter((c) => c.category === 'team').length, 14);

    const repoRoot = path.resolve(process.cwd(), '../..');
    fs.mkdirSync(path.join(tmpWorkspace, 'scripts'), { recursive: true });
    fs.copyFileSync(path.join(repoRoot, 'scripts', 'resolve_skills.py'), path.join(tmpWorkspace, 'scripts', 'resolve_skills.py'));

    const skillRes = await app.inject({
      method: 'GET',
      url: '/api/v1/workspace/skills?command=/tdd-ca-agent&track=SDLC',
    });
    assert.equal(skillRes.statusCode, 200);
    const skillBody = skillRes.json();
    assert.ok(Array.isArray(skillBody.active));
    assert.ok(skillBody.active.some((s: { name: string }) => s.name === 'tdd-enforcer'));
    assert.ok(skillBody.team_context?.teams?.includes('team-4'));

    const teamSkillRes = await app.inject({
      method: 'GET',
      url: '/api/v1/workspace/skills?command=/team-3-ca-agent&track=SDLC',
    });
    assert.equal(teamSkillRes.statusCode, 200);
    const teamSkillBody = teamSkillRes.json();
    assert.equal(teamSkillBody.team_context?.team_id, 'team-3');
    assert.equal(teamSkillBody.best_git_refs?.[0]?.repo, 'vercel-labs/agent-skills');
    assert.ok(Array.isArray(teamSkillBody.active) && teamSkillBody.active.length > 0);
  });

  it('enforces meetingsEnabled default false, validates/normalizes provider URLs, and provisions system-defined custom rooms', async () => {
    const provRes = await app.inject({ method: 'GET', url: '/api/v1/meetings/providers' });
    assert.equal(provRes.statusCode, 200);
    const provBody = provRes.json();
    assert.equal(provBody.meetingsEnabled, false);
    assert.equal(provBody.providers.length, 4);

    const blockedRes = await app.inject({
      method: 'POST',
      url: '/api/v1/meetings',
      payload: { title: 'Blocked Sync', provider: 'google_meet', meetingUrl: 'abc-defg-hij' },
    });
    assert.equal(blockedRes.statusCode, 403);

    const enableRes = await app.inject({
      method: 'PUT',
      url: '/api/v1/settings',
      payload: { meetingsEnabled: true, customMeetBaseUrl: 'https://meet.internal.local' },
    });
    assert.equal(enableRes.statusCode, 200);

    const badUrlRes = await app.inject({
      method: 'POST',
      url: '/api/v1/meetings',
      payload: { title: 'XSS Sync', provider: 'custom', meetingUrl: 'javascript:alert(1)' },
    });
    assert.equal(badUrlRes.statusCode, 400);

    const meetRes = await app.inject({
      method: 'POST',
      url: '/api/v1/meetings',
      payload: {
        title: 'Arch Review',
        provider: 'google_meet',
        meetingUrl: 'abc-defg-hij',
        presentationMode: true,
      },
    });
    assert.equal(meetRes.statusCode, 201);
    const meetBody = meetRes.json();
    assert.equal(meetBody.meetingUrl, 'https://meet.google.com/abc-defg-hij');
    assert.equal(meetBody.presentationMode, true);

    const customProvisionRes = await app.inject({
      method: 'POST',
      url: `/api/v1/meetings/${meetBody.id}/provision`,
      payload: { provider: 'custom', presentationMode: true },
    });
    assert.equal(customProvisionRes.statusCode, 200);
    const customBody = customProvisionRes.json();
    assert.ok(customBody.meetingUrl.startsWith('https://meet.internal.local/sdd-'));
    assert.ok(customBody.meetingUrl.includes('presentation=1'));
    assert.equal(customBody.embeddable, true);
  });

  it('supports full CRUD for projects, tasks, boards, members, meetings, and safe doc viewer', async () => {
    // Bootstrap includes governance fields
    const bootRes = await app.inject({ method: 'GET', url: '/api/v1/bootstrap' });
    assert.equal(bootRes.statusCode, 200);
    const boot = bootRes.json();
    assert.ok(Array.isArray(boot.workspaceContext.adrs));
    assert.ok(Array.isArray(boot.workspaceContext.changeRequests));
    assert.ok(Array.isArray(boot.workspaceContext.approvals));
    assert.ok(typeof boot.workspaceContext.trackers?.errorsOpen === 'number');

    // Safe doc viewer reads docs/spec.md and blocks traversal
    const docOk = await app.inject({ method: 'GET', url: '/api/v1/workspace/doc?path=docs/spec.md' });
    assert.equal(docOk.statusCode, 200);
    assert.ok(docOk.json().content.length > 0);

    const docBlocked = await app.inject({ method: 'GET', url: '/api/v1/workspace/doc?path=../package.json' });
    assert.equal(docBlocked.statusCode, 403);

    // Protect primary workspace project from deletion
    const delPrimary = await app.inject({ method: 'DELETE', url: '/api/v1/projects/proj-workspace' });
    assert.equal(delPrimary.statusCode, 400);

    // Create & delete custom project
    const projRes = await app.inject({
      method: 'POST',
      url: '/api/v1/projects',
      payload: { name: 'Temp Project', description: 'Test', branch: 'main' },
    });
    assert.equal(projRes.statusCode, 201);
    const projId = projRes.json().id;
    const delProj = await app.inject({ method: 'DELETE', url: `/api/v1/projects/${projId}` });
    assert.equal(delProj.statusCode, 200);

    // Create & delete task
    const taskRes = await app.inject({
      method: 'POST',
      url: '/api/v1/tasks',
      payload: { title: 'Temp Task', status: 'backlog', priority: 'low' },
    });
    assert.equal(taskRes.statusCode, 201);
    const delTask = await app.inject({ method: 'DELETE', url: `/api/v1/tasks/${taskRes.json().id}` });
    assert.equal(delTask.statusCode, 200);

    // Create, patch & delete board
    const boardRes = await app.inject({
      method: 'POST',
      url: '/api/v1/boards',
      payload: { name: 'Squad Alpha', subtitle: 'Core', memberIds: ['mem-lead'] },
    });
    assert.equal(boardRes.statusCode, 201);
    const boardId = boardRes.json().id;
    const patchBoard = await app.inject({
      method: 'PATCH',
      url: `/api/v1/boards/${boardId}`,
      payload: { name: 'Squad Beta', memberIds: ['mem-lead', 'mem-agent-sdd'] },
    });
    assert.equal(patchBoard.statusCode, 200);
    assert.equal(patchBoard.json().name, 'Squad Beta');
    const delBoard = await app.inject({ method: 'DELETE', url: `/api/v1/boards/${boardId}` });
    assert.equal(delBoard.statusCode, 200);

    // Create, patch & delete member (and protect mem-lead)
    const delLead = await app.inject({ method: 'DELETE', url: '/api/v1/members/mem-lead' });
    assert.equal(delLead.statusCode, 400);
    const memRes = await app.inject({
      method: 'POST',
      url: '/api/v1/members',
      payload: { name: 'QA Bot', role: 'Tester', kind: 'agent' },
    });
    assert.equal(memRes.statusCode, 201);
    const memId = memRes.json().id;
    const patchMem = await app.inject({
      method: 'PATCH',
      url: `/api/v1/members/${memId}`,
      payload: { status: 'focus' },
    });
    assert.equal(patchMem.statusCode, 200);
    assert.equal(patchMem.json().status, 'focus');
    const delMem = await app.inject({ method: 'DELETE', url: `/api/v1/members/${memId}` });
    assert.equal(delMem.statusCode, 200);
  });
});
