import fs from 'node:fs';
import path from 'node:path';
import { FastifyInstance } from 'fastify';
import { dispatchToLocalAgentCli, queueDashboardRequest } from '../services/agentBridge.js';
import {
  ChatEnginePreference,
  getAvailableProviders,
  IntentGatePayload,
  orchestrateChatMessage,
} from '../services/chatOrchestrator.js';
import { getRemoteOriginUrl } from '../services/contextGraph.js';
import { resolveWorkspaceRoot, scanWorkspace } from '../services/workspaceScanner.js';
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

export function registerChatRoutes(app: FastifyInstance, { db, broadcast }: RouteContext): void {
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
}
