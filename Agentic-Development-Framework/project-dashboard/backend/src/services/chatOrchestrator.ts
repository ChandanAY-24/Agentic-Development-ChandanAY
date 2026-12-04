import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { DbAdapter } from '../db/adapter.js';
import {
  dispatchToLocalAgentCli,
  queueDashboardRequest,
  syncTaskToDocs,
} from './agentBridge.js';
import {
  buildCommitHref,
  buildFileHref,
  ChatCitation,
  verifyAndExtractCitations,
} from './citationGuard.js';
import {
  buildProjectContextBundle,
  extractQueryKeywords,
  ProjectContextBundle,
  searchWorkspaceCode,
} from './contextGraph.js';
import { writeLog } from './logger.js';
import { queryProjectHistory } from './projectHistory.js';
import { syncWorkspaceToDb } from './workspaceSync.js';

export type ChatExecutionMode = 'deterministic' | 'cli' | 'llm';
export type ChatEnginePreference = 'hybrid' | 'deterministic' | 'cli' | 'llm';

export interface IntentGateOption {
  id: string;
  label: string;
  description?: string;
}

export interface IntentGatePayload {
  status: 'needs_clarification' | 'confirmed';
  question: string;
  dimension: 'scope' | 'architecture' | 'spec' | 'security' | 'non_goals';
  options: IntentGateOption[];
  originalInstruction: string;
  selectedOptionId?: string;
}

export interface OrchestratorInput {
  db: DbAdapter;
  projectRoot: string;
  senderId: string;
  content: string;
  threadId?: string;
  enginePreference?: ChatEnginePreference;
  llmProvider?: 'gemini' | 'openai' | 'anthropic' | 'ollama';
  llmModel?: string;
  includeLogs?: boolean;
  contextBudget?: number;
}

export interface OrchestratorReply {
  senderId: string;
  targetAgent: string;
  content: string;
  kind: 'text' | 'intent_gate';
  mode: ChatExecutionMode;
  citations: ChatCitation[];
  intentGate?: IntentGatePayload;
  tokensUsed: number;
  shouldRefreshWorkspace?: boolean;
}

const AGENT_ROLE_MAP: Record<string, { memberId: string; commandFile: string; roleTitle: string }> = {
  sdd: { memberId: 'mem-agent-sdd', commandFile: 'plan-ca-agent.md', roleTitle: 'Agentic-Development Lead Agent' },
  adlc: { memberId: 'mem-agent-sdd', commandFile: 'team-ecosystem-ca-agent.md', roleTitle: 'ADLC & 14-Team Orchestrator' },
  agent: { memberId: 'mem-agent-sdd', commandFile: 'spec-check-ca-agent.md', roleTitle: 'Agent Contract Specialist' },
  eval: { memberId: 'mem-agent-sdd', commandFile: 'testing-ca-agent.md', roleTitle: 'ADLC Evals Engineer' },
  architect: { memberId: 'mem-agent-sdd', commandFile: 'plan-ca-agent.md', roleTitle: 'Architecture & Plan Agent' },
  plan: { memberId: 'mem-agent-sdd', commandFile: 'plan-ca-agent.md', roleTitle: 'Planning Agent' },
  tdd: { memberId: 'mem-agent-sdd', commandFile: 'tdd-ca-agent.md', roleTitle: 'TDD & Eval Engineer Agent' },
  security: { memberId: 'mem-agent-sdd', commandFile: 'security-audit-ca-agent.md', roleTitle: 'AI Security Auditor Agent' },
  reviewer: { memberId: 'mem-agent-sdd', commandFile: 'review-ca-agent.md', roleTitle: 'Code Review Agent' },
  debugger: { memberId: 'mem-agent-sdd', commandFile: 'errorlogs-ca-agent.md', roleTitle: 'Debugging & ErrorLog Agent' },
};

export function parseTargetAgent(content: string): { targetAgent: string; cleanedContent: string } {
  const match = content.match(/^@([a-z0-9_-]+)\s+([\s\S]+)$/i);
  if (!match) {
    return { targetAgent: 'sdd', cleanedContent: content.trim() };
  }
  const tag = match[1].toLowerCase();
  return { targetAgent: tag, cleanedContent: match[2].trim() };
}

function loadAgentContractExcerpt(projectRoot: string, targetAgent: string): string {
  const mapped = AGENT_ROLE_MAP[targetAgent];
  const cmdName = mapped
    ? mapped.commandFile
    : /^team-\d+$/.test(targetAgent)
      ? `${targetAgent}-ca-agent.md`
      : 'plan-ca-agent.md';
  const filePath = path.join(projectRoot, '.agents', 'commands', cmdName);
  if (!fs.existsSync(filePath)) return '';
  try {
    return fs.readFileSync(filePath, 'utf8').slice(0, 1400);
  } catch {
    return '';
  }
}

export function detectAmbiguousBuildRequest(
  cleanedContent: string
): IntentGatePayload | null {
  let instruction = cleanedContent;
  const isDevelopCmd = /^\/develop\b/i.test(cleanedContent);
  if (isDevelopCmd) {
    instruction = cleanedContent.replace(/^\/develop\s*/i, '').trim();
  }
  const isBuildIntent =
    isDevelopCmd ||
    /^(build|create|implement|add|refactor|migrate)\s+/i.test(cleanedContent);

  if (!isBuildIntent || !instruction) return null;

  const words = instruction.split(/\s+/).filter(Boolean);
  const hasSpecificFileOrSpec =
    /(AGENT-\d+|EVAL-AGENT\d+|FEAT-\d+|TASK-\d+|REQ-\d+|\.[a-z]{1,4}\b|docs\/|src\/)/i.test(instruction);

  if (words.length >= 10 && hasSpecificFileOrSpec) {
    return null;
  }

  return {
    status: 'needs_clarification',
    question: `Before queueing "${instruction}", which Agentic-Development scope & track should agents follow?`,
    dimension: 'scope',
    originalInstruction: instruction,
    options: [
      {
        id: 'prototype-ui',
        label: 'Stage A: Frontend-First Prototype',
        description: 'Build UI/UX & mock state first for sensory demo (/run-ca-agent) before backend.',
      },
      {
        id: 'spec-tdd',
        label: 'Stage B/C: Agent Contract Lock & Evals',
        description: 'Draft/update AGENT-### contract in docs/agents/ (or docs/features/) then implement via Red-Green-Refactor & ADLC evals.',
      },
      {
        id: 'quick-task',
        label: 'Queue Direct Inbox Request',
        description: 'Queue directly to docs/dashboard-inbox.md as a single bounded task.',
      },
    ],
  };
}

export function getAvailableProviders(): {
  cli: boolean;
  gemini: boolean;
  openai: boolean;
  anthropic: boolean;
  ollama: boolean;
} {
  return {
    cli: Boolean(process.env.AGENT_CLI_CMD?.trim()),
    gemini: Boolean(process.env.GEMINI_API_KEY?.trim()),
    openai: Boolean(process.env.OPENAI_API_KEY?.trim()),
    anthropic: Boolean(process.env.ANTHROPIC_API_KEY?.trim()),
    ollama: Boolean(process.env.OLLAMA_BASE_URL?.trim()),
  };
}

async function callLlmProvider(
  provider: 'gemini' | 'openai' | 'anthropic' | 'ollama',
  model: string,
  systemPrompt: string,
  userPrompt: string
): Promise<{ text: string; tokensUsed: number } | null> {
  try {
    if (provider === 'gemini' && process.env.GEMINI_API_KEY) {
      const apiKey = process.env.GEMINI_API_KEY.trim();
      const targetModel = model || 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        usageMetadata?: { totalTokenCount?: number };
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (!text) return null;
      return { text, tokensUsed: data.usageMetadata?.totalTokenCount ?? 0 };
    }

    if (provider === 'openai' && process.env.OPENAI_API_KEY) {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.OPENAI_API_KEY.trim()}`,
        },
        body: JSON.stringify({
          model: model || 'gpt-4o-mini',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
        usage?: { total_tokens?: number };
      };
      const text = data.choices?.[0]?.message?.content?.trim();
      if (!text) return null;
      return { text, tokensUsed: data.usage?.total_tokens ?? 0 };
    }

    if (provider === 'anthropic' && process.env.ANTHROPIC_API_KEY) {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': process.env.ANTHROPIC_API_KEY.trim(),
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: model || 'claude-3-5-sonnet-latest',
          max_tokens: 1024,
          system: systemPrompt,
          messages: [{ role: 'user', content: userPrompt }],
        }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        content?: Array<{ text?: string }>;
        usage?: { input_tokens?: number; output_tokens?: number };
      };
      const text = data.content?.[0]?.text?.trim();
      if (!text) return null;
      return {
        text,
        tokensUsed: (data.usage?.input_tokens ?? 0) + (data.usage?.output_tokens ?? 0),
      };
    }

    if (provider === 'ollama' && process.env.OLLAMA_BASE_URL) {
      const base = process.env.OLLAMA_BASE_URL.trim().replace(/\/+$/, '');
      const res = await fetch(`${base}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: model || 'llama3.1',
          stream: false,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { message?: { content?: string } };
      const text = data.message?.content?.trim();
      if (!text) return null;
      return { text, tokensUsed: 0 };
    }
  } catch (err) {
    writeLog('error.log', `LLM provider ${provider} failed: ${String(err)}`);
  }
  return null;
}

function runLocalCliQuery(projectRoot: string, prompt: string): Promise<string | null> {
  const cmdTemplate = process.env.AGENT_CLI_CMD?.trim();
  if (!cmdTemplate) return Promise.resolve(null);
  const parts = cmdTemplate.match(/(?:[^\s"]+|"[^"]*")+/g)?.map((p) => p.replace(/^"|"$/g, '')) ?? [];
  const bin = parts[0];
  if (!bin) return Promise.resolve(null);

  return new Promise((resolve) => {
    execFile(bin, [...parts.slice(1), prompt], { cwd: projectRoot, timeout: 25000 }, (err, stdout) => {
      if (err || !stdout?.trim()) {
        resolve(null);
        return;
      }
      resolve(stdout.trim());
    });
  });
}

async function handleDeterministicQuery(
  db: DbAdapter,
  bundle: ProjectContextBundle,
  cleanedContent: string,
  senderId: string
): Promise<{ text: string; shouldRefreshWorkspace?: boolean }> {
  const { scan, projectRoot, remoteOriginUrl } = bundle;
  const lower = cleanedContent.toLowerCase();

  // Explicit slash commands
  if (cleanedContent.startsWith('/')) {
    const [cmdRaw, ...restParts] = cleanedContent.split(/\s+/);
    const cmd = cmdRaw.toLowerCase();
    const argText = restParts.join(' ').trim();

    if (cmd === '/status') {
      const dbTasks = await db.query<{ status: string }>('SELECT status FROM tasks');
      const done = dbTasks.filter((t) => t.status === 'done').length;
      return {
        text: `**${scan.projectName}** · branch \`${scan.gitBranch}\` (${scan.gitDirtyCount} modified) · **${scan.features.length}** specs (${scan.specStatus}) · **${done}/${dbTasks.length}** tasks done · [Open Projects](/projects) · [Analytics](/analytics)`,
      };
    }
    if (cmd === '/specs') {
      if (scan.features.length === 0) {
        return { text: `No feature specs indexed in [docs/spec.md](${buildFileHref('docs/spec.md')}) yet.` };
      }
      const list = scan.features
        .slice(0, 8)
        .map((f) => `- **${f.id}** (${f.status}): [${f.title}](${buildFileHref(f.filePath)})`)
        .join('\n');
      return { text: `**Feature Specs (${scan.features.length}):**\n${list}` };
    }
    if (cmd === '/tasks') {
      const dbTasks = await db.query<{ title: string; status: string }>(
        'SELECT title, status FROM tasks ORDER BY status ASC LIMIT 8'
      );
      if (dbTasks.length === 0) return { text: 'No tasks yet. Use `/task <title>` to create one.' };
      const list = dbTasks.map((t) => `- \`[${t.status}]\` ${t.title}`).join('\n');
      return { text: `**Tasks** ([Board](/projects)):\n${list}` };
    }
    if (cmd === '/git') {
      if (scan.gitDirtyFiles.length === 0) {
        return { text: `Branch \`${scan.gitBranch}\` is clean.` };
      }
      const links = scan.gitDirtyFiles
        .slice(0, 8)
        .map((f) => `[${f}](${buildFileHref(f)})`)
        .join(', ');
      return { text: `Modified on \`${scan.gitBranch}\` (${scan.gitDirtyCount}): ${links}` };
    }
    if (cmd === '/commands') {
      const wfCount = scan.commands.filter((c) => c.category === 'workflow').length;
      const tmCount = scan.commands.filter((c) => c.category === 'team').length;
      return {
        text:
          scan.commands.length > 0
            ? `Available Agentic-Development commands (${scan.commands.length}: ${wfCount} workflow + ${tmCount} team): ${scan.commands
                .slice(0, 12)
                .map((c) => `\`${c.command}\``)
                .join(', ')}`
            : 'No `.agents/commands/*-ca-agent.md` found in this repository.',
      };
    }
    if (cmd === '/sync') {
      await syncWorkspaceToDb(db, projectRoot);
      return {
        text: `Synced **${scan.projectName}** (${scan.features.length} specs, ${scan.recentCommits.length} commits).`,
        shouldRefreshWorkspace: true,
      };
    }
    if (cmd === '/task' && argText) {
      const matchedProjects = await db.query<{ id: string }>(
        'SELECT id FROM projects WHERE repo_path = ? LIMIT 1',
        [projectRoot]
      );
      const rows = matchedProjects.length > 0
        ? matchedProjects
        : await db.query<{ id: string }>('SELECT id FROM projects LIMIT 1');
      const projectId = rows[0]?.id ?? 'proj-default';
      const taskId = `task-${Date.now()}`;
      await db.execute(
        `INSERT INTO tasks (id, project_id, assignee_id, title, status, priority, due_date, estimated_tokens, tier)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [taskId, projectId, senderId, argText, 'backlog', 'medium', new Date().toISOString().slice(0, 10), 0, 'standard']
      );
      syncTaskToDocs(projectRoot, { id: taskId, title: argText, status: 'backlog', priority: 'medium' });
      queueDashboardRequest(projectRoot, {
        kind: 'task',
        target: taskId,
        instruction: `Develop task ${taskId}: ${argText}`,
      });
      return {
        text: `Created task **${taskId}** ("${argText}") in [Projects Board](/projects) & queued in [docs/dashboard-inbox.md](${buildFileHref('docs/dashboard-inbox.md')}).`,
        shouldRefreshWorkspace: true,
      };
    }
    if (cmd === '/history' || cmd === '/changelog' || cmd === '/decisions') {
      const terms = extractQueryKeywords(argText);
      const history = await queryProjectHistory(db, projectRoot, terms, { limit: 10 });
      const commitLines = history.commits
        .slice(0, 6)
        .map((c) => {
          const href = buildCommitHref(c.hash, remoteOriginUrl);
          const ref = href ? `[${c.shortHash}](${href})` : `\`${c.shortHash}\``;
          return `- ${ref} (${c.date}, ${c.author}): ${c.subject}`;
        })
        .join('\n');
      const extra =
        cmd === '/changelog' && history.changelogMatches.length > 0
          ? `\n\n**CHANGELOG.md:**\n${history.changelogMatches.map((l) => `- ${l}`).join('\n')}`
          : cmd === '/decisions' && history.decisionMatches.length > 0
            ? `\n\n**Decisions:**\n${history.decisionMatches.map((l) => `- ${l}`).join('\n')}`
            : '';
      return {
        text: `**Project History (${scan.projectName}):**\n${commitLines || 'No git commits found.'}${extra}`,
      };
    }
    if (cmd === '/search' && argText) {
      const matches = searchWorkspaceCode(projectRoot, [argText], 8);
      if (matches.length === 0) {
        return { text: `No matches found for \`${argText}\` in \`${scan.projectName}\`.` };
      }
      const lines = matches
        .map((m) => `- [${m.path}#L${m.line}](${buildFileHref(m.path, `L${m.line}`)}) — \`${m.snippet}\``)
        .join('\n');
      return { text: `**Search results for \`${argText}\`:**\n${lines}` };
    }
    if (cmd === '/errors') {
      if (bundle.recentErrorsTail.length === 0) {
        return { text: 'No recent error lines found in `logs/error.log`.' };
      }
      return {
        text: `**Recent Error Log** ([logs/error.log](${buildFileHref('logs/error.log')})):\n\`\`\`\n${bundle.recentErrorsTail.join('\n')}\n\`\`\``,
      };
    }
    if (cmd === '/inbox') {
      if (scan.inbox.length === 0) {
        return { text: 'No items in `docs/dashboard-inbox.md`.' };
      }
      const lines = scan.inbox
        .slice(0, 8)
        .map((i) => `- **${i.id}** \`[${i.status}]\` ${i.instruction}`)
        .join('\n');
      return {
        text: `**Agent Inbox** ([docs/dashboard-inbox.md](${buildFileHref('docs/dashboard-inbox.md')})):\n${lines}`,
      };
    }
    if (cmd === '/help') {
      return {
        text: 'Commands: `/status`, `/specs`, `/tasks`, `/git`, `/history [query]`, `/changelog`, `/decisions`, `/search <symbol>`, `/errors`, `/inbox`, `/commands`, `/sync`, `/task <title>`, `/develop <instruction>` — or ask any natural-language question about this project!',
      };
    }
  }

  // Natural-language Universal Project & History Q&A
  const keywords = extractQueryKeywords(cleanedContent);
  const isHistoryQuery =
    /(history|when|who|changed|commit|changelog|decision|past|previous|last\s+meeting|timeline|author|contributor)/i.test(
      lower
    );

  if (isHistoryQuery) {
    const history = await queryProjectHistory(db, projectRoot, keywords, { limit: 8 });
    const parts: string[] = [];
    if (history.commits.length > 0) {
      parts.push(
        `**Relevant Commits (${scan.projectName}):**\n` +
          history.commits
            .slice(0, 5)
            .map((c) => {
              const href = buildCommitHref(c.hash, remoteOriginUrl);
              const ref = href ? `[${c.shortHash}](${href})` : `\`${c.shortHash}\``;
              return `- ${ref} (${c.date}, ${c.author}): ${c.subject}`;
            })
            .join('\n')
      );
    }
    if (history.changelogMatches.length > 0) {
      parts.push(
        `**Changelog** ([CHANGELOG.md](${buildFileHref('CHANGELOG.md')})):\n` +
          history.changelogMatches.slice(0, 4).map((l) => `- ${l}`).join('\n')
      );
    }
    if (history.decisionMatches.length > 0) {
      parts.push(
        `**Decision Log** ([docs/decision-log.md](${buildFileHref('docs/decision-log.md')})):\n` +
          history.decisionMatches.slice(0, 4).map((l) => `- ${l}`).join('\n')
      );
    }
    if (/meeting|action/i.test(lower) && history.meetingNotes.length > 0) {
      parts.push(
        `**Recent Meetings** ([Meetings](/meetings)):\n` +
          history.meetingNotes
            .slice(0, 3)
            .map((m) => `- **${m.title}** (${m.scheduledAt.slice(0, 10)}): ${m.actionItems.join('; ') || 'No action items'}`)
            .join('\n')
      );
    }
    if (parts.length > 0) {
      return { text: parts.join('\n\n') };
    }
  }

  // Token / analytics query
  if (/\b(tokens?|cost|budget|spend|burn|analytics)\b/i.test(lower) && !/where\s+is\b/i.test(lower)) {
    const totals = await db.query<{ tokens: number; cost: number }>(
      'SELECT COALESCE(SUM(input_tokens + output_tokens), 0) AS tokens, COALESCE(SUM(cost_usd), 0) AS cost FROM token_events'
    );
    const row = totals[0] ?? { tokens: 0, cost: 0 };
    return {
      text: `Total recorded token usage: **${Number(row.tokens).toLocaleString()} tokens** (**$${Number(row.cost).toFixed(4)}**) across workspace \`${scan.projectName}\`. View breakdown in [Analytics](/analytics).`,
    };
  }

  // Code / Architecture / Spec search fallback
  if (bundle.codeMatches.length > 0) {
    const lines = bundle.codeMatches
      .slice(0, 6)
      .map((m) => `- [${m.path}#L${m.line}](${buildFileHref(m.path, `L${m.line}`)}) — \`${m.snippet}\``)
      .join('\n');
    return {
      text: `Found **${bundle.codeMatches.length}** grounded references in **${scan.projectName}** (\`${scan.gitBranch}\`):\n${lines}`,
    };
  }

  return {
    text: `**${scan.projectName}** (\`${scan.techStack.join(', ') || 'universal workspace'}\`, branch \`${scan.gitBranch}\`, ${scan.features.length} specs, ${scan.recentCommits.length} recent commits). Ask about \`/history\`, \`/search <symbol>\`, \`/specs\`, \`/tasks\`, or mention \`@architect\` / \`@tdd\` / \`@security\`.`,
  };
}

export async function orchestrateChatMessage(
  input: OrchestratorInput
): Promise<OrchestratorReply> {
  const { targetAgent, cleanedContent } = parseTargetAgent(input.content);
  const roleInfo = AGENT_ROLE_MAP[targetAgent] ?? AGENT_ROLE_MAP.sdd;
  const bundle = buildProjectContextBundle(input.projectRoot, cleanedContent, {
    includeLogs: input.includeLogs,
    maxContextChars: input.contextBudget,
  });

  // 1. Interactive Intent & Ambiguity Gate for vague build/develop requests
  const gate = detectAmbiguousBuildRequest(cleanedContent);
  if (gate) {
    return {
      senderId: roleInfo.memberId,
      targetAgent,
      content: gate.question,
      kind: 'intent_gate',
      mode: 'deterministic',
      citations: [],
      intentGate: gate,
      tokensUsed: 0,
    };
  }

  // Handle explicit /develop with clear detailed instruction
  if (/^\/develop\s+/i.test(cleanedContent)) {
    const instruction = cleanedContent.replace(/^\/develop\s+/i, '').trim();
    const item = queueDashboardRequest(bundle.projectRoot, {
      kind: 'feature',
      target: bundle.scan.projectName,
      instruction,
    });
    const cliTriggered = dispatchToLocalAgentCli(bundle.projectRoot, instruction);
    const rawText = item
      ? `Queued **${item.id}** in [docs/dashboard-inbox.md](${buildFileHref('docs/dashboard-inbox.md')})${cliTriggered ? ' & dispatched to `AGENT_CLI_CMD`' : ''}: "${instruction}"`
      : 'Could not queue request (`docs/` directory not found in target project).';
    const verified = verifyAndExtractCitations(bundle.projectRoot, rawText, {
      remoteOriginUrl: bundle.remoteOriginUrl,
    });
    return {
      senderId: roleInfo.memberId,
      targetAgent,
      content: verified.content,
      kind: 'text',
      mode: cliTriggered ? 'cli' : 'deterministic',
      citations: verified.citations,
      tokensUsed: 0,
      shouldRefreshWorkspace: true,
    };
  }

  const pref: ChatEnginePreference = input.enginePreference ?? 'hybrid';
  const isSlashCmd = cleanedContent.startsWith('/');
  const providers = getAvailableProviders();

  // 2. Build grounded system prompt for CLI or LLM if applicable
  const roleContract = loadAgentContractExcerpt(bundle.projectRoot, targetAgent);
  const systemPrompt = [
    `You are ${roleInfo.roleTitle} (@${targetAgent}) assisting a developer on project "${bundle.scan.projectName}" (${bundle.projectRoot}).`,
    `STRICT ACCURACY RULES:`,
    `1. Only cite file paths, symbols, and commits present in the provided context. Format file citations as [VERIFIED: relative/path#Lline] or Markdown links.`,
    `2. Mark any unverified inference as [ASSUMPTION — NEEDS CONFIRMATION].`,
    `3. Be concise, technical, and actionable.`,
    roleContract ? `\nRole Contract:\n${roleContract}` : '',
    `\nProject Context:\n- Branch: ${bundle.scan.gitBranch} (${bundle.scan.gitDirtyCount} modified)\n- Tech Stack: ${bundle.scan.techStack.join(', ')}\n- Specs: ${bundle.scan.features.map((f) => `${f.id}:${f.status}`).join(', ') || 'None'}`,
    bundle.specExcerpt ? `\ndocs/spec.md:\n${bundle.specExcerpt}` : '',
    bundle.memoryExcerpt ? `\ndocs/memory.md:\n${bundle.memoryExcerpt}` : '',
    bundle.codeMatches.length > 0
      ? `\nMatched Code Snippets:\n${bundle.codeMatches.map((m) => `${m.path}:${m.line}: ${m.snippet}`).join('\n')}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  // 3. Mode B: Local CLI execution (when selected or hybrid + natural language + CLI configured)
  if (!isSlashCmd && (pref === 'cli' || (pref === 'hybrid' && providers.cli && !providers.gemini && !providers.openai && !providers.anthropic))) {
    const cliOut = await runLocalCliQuery(
      bundle.projectRoot,
      `${systemPrompt}\n\nDeveloper Question:\n${cleanedContent}`
    );
    if (cliOut) {
      const verified = verifyAndExtractCitations(bundle.projectRoot, cliOut, {
        remoteOriginUrl: bundle.remoteOriginUrl,
      });
      return {
        senderId: roleInfo.memberId,
        targetAgent,
        content: verified.content,
        kind: 'text',
        mode: 'cli',
        citations: verified.citations,
        tokensUsed: 0,
      };
    }
  }

  // 4. Mode C: Optional LLM API (when selected or hybrid + API key present)
  if (!isSlashCmd && (pref === 'llm' || pref === 'hybrid')) {
    const selectedProvider =
      input.llmProvider ??
      (providers.gemini
        ? 'gemini'
        : providers.openai
          ? 'openai'
          : providers.anthropic
            ? 'anthropic'
            : providers.ollama
              ? 'ollama'
              : undefined);

    if (selectedProvider && providers[selectedProvider]) {
      const llmRes = await callLlmProvider(
        selectedProvider,
        input.llmModel ?? '',
        systemPrompt,
        cleanedContent
      );
      if (llmRes) {
        const verified = verifyAndExtractCitations(bundle.projectRoot, llmRes.text, {
          remoteOriginUrl: bundle.remoteOriginUrl,
        });
        return {
          senderId: roleInfo.memberId,
          targetAgent,
          content: verified.content,
          kind: 'text',
          mode: 'llm',
          citations: verified.citations,
          tokensUsed: llmRes.tokensUsed,
        };
      }
    }
  }

  // 5. Mode A: Deterministic Local Workspace & History Engine (always available)
  const det = await handleDeterministicQuery(input.db, bundle, cleanedContent, input.senderId);
  const verified = verifyAndExtractCitations(bundle.projectRoot, det.text, {
    remoteOriginUrl: bundle.remoteOriginUrl,
  });

  return {
    senderId: roleInfo.memberId,
    targetAgent,
    content: verified.content,
    kind: 'text',
    mode: 'deterministic',
    citations: verified.citations,
    tokensUsed: 0,
    shouldRefreshWorkspace: det.shouldRefreshWorkspace,
  };
}
