import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { writeLog } from './logger.js';

export type InboxStatus = 'PENDING' | 'IN_PROGRESS' | 'DONE';

export interface DashboardInboxItem {
  id: string;
  createdAt: string;
  kind: string;
  target: string;
  instruction: string;
  status: InboxStatus;
}

const INBOX_MARKER = '<!-- DASHBOARD-INBOX-ROWS -->';

const INBOX_TOP = `# Dashboard Agent Inbox

> **Document class:** Living feature/specification  
> **Framework:** Agentic-Development  
> **Guideline baseline:** 1.0.0  
> **Status:** Active; auto-synced with Project Dashboard

## Purpose

Queues dashboard-created feature requests, tasks, and updates for AI coding agents to develop.

## Agent read trigger

**MUST** read or consult this file: Before starting work or when running \`/implement-ca-agent\` or \`/task-ca-agent\`.

## Queue

| ID | Created At | Type | Target | Instruction | Status |
|---|---|---|---|---|---|
${INBOX_MARKER}
`;

const INBOX_BOTTOM = `
## Evidence and change control

- **MUST** record owner, revision/date, and traceable evidence when marking items \`DONE\`.

## Agentic-Development enforcement

- **MUST** verify the latest approved feature spec version before changing production implementation.
`;

function sanitizeCell(value: string): string {
  return value.replace(/\|/g, '/').replace(/\r?\n/g, ' ').trim();
}

export function readDashboardInbox(workspaceRoot: string): DashboardInboxItem[] {
  const inboxPath = path.join(workspaceRoot, 'docs', 'dashboard-inbox.md');
  if (!fs.existsSync(inboxPath)) return [];
  try {
    const raw = fs.readFileSync(inboxPath, 'utf8');
    const items: DashboardInboxItem[] = [];
    for (const line of raw.split(/\r?\n/)) {
      if (!line.startsWith('|')) continue;
      const cells = line
        .split('|')
        .slice(1, -1)
        .map((c) => c.trim());
      if (cells.length < 6 || !/^REQ-\d+/i.test(cells[0])) continue;
      const st = cells[5].toUpperCase();
      const status: InboxStatus = st === 'DONE' ? 'DONE' : st === 'IN_PROGRESS' ? 'IN_PROGRESS' : 'PENDING';
      items.push({
        id: cells[0],
        createdAt: cells[1],
        kind: cells[2],
        target: cells[3],
        instruction: cells[4],
        status,
      });
    }
    return items;
  } catch {
    return [];
  }
}

export function queueDashboardRequest(
  workspaceRoot: string,
  input: { kind: string; target: string; instruction: string; status?: InboxStatus }
): DashboardInboxItem | null {
  const docsDir = path.join(workspaceRoot, 'docs');
  if (!fs.existsSync(docsDir)) return null;
  const inboxPath = path.join(docsDir, 'dashboard-inbox.md');
  const existing = readDashboardInbox(workspaceRoot);
  const nextNum =
    existing.reduce((max, item) => {
      const m = item.id.match(/REQ-(\d+)/i);
      return m ? Math.max(max, Number(m[1])) : max;
    }, 0) + 1;
  const item: DashboardInboxItem = {
    id: `REQ-${String(nextNum).padStart(3, '0')}`,
    createdAt: new Date().toISOString(),
    kind: sanitizeCell(input.kind),
    target: sanitizeCell(input.target),
    instruction: sanitizeCell(input.instruction),
    status: input.status ?? 'PENDING',
  };

  if (!fs.existsSync(inboxPath)) {
    fs.writeFileSync(inboxPath, `${INBOX_TOP}${INBOX_BOTTOM}`, 'utf8');
  }
  const row = `| ${item.id} | ${item.createdAt} | ${item.kind} | ${item.target} | ${item.instruction} | ${item.status} |`;
  const cur = fs.readFileSync(inboxPath, 'utf8');
  if (cur.includes(INBOX_MARKER)) {
    fs.writeFileSync(inboxPath, cur.replace(INBOX_MARKER, `${INBOX_MARKER}\n${row}`), 'utf8');
  } else {
    fs.appendFileSync(inboxPath, `${row}\n`, 'utf8');
  }
  writeLog('server.log', `Queued dashboard request ${item.id}: ${item.instruction}`);
  return item;
}

export function updateInboxStatus(
  workspaceRoot: string,
  id: string,
  status: InboxStatus
): DashboardInboxItem | null {
  const inboxPath = path.join(workspaceRoot, 'docs', 'dashboard-inbox.md');
  if (!fs.existsSync(inboxPath)) return null;
  const items = readDashboardInbox(workspaceRoot);
  let updated: DashboardInboxItem | null = null;
  const nextItems = items.map((item) => {
    if (item.id.toLowerCase() === id.toLowerCase()) {
      updated = { ...item, status };
      return updated;
    }
    return item;
  });
  if (!updated) return null;
  const rows = nextItems
    .map(
      (i) =>
        `| ${i.id} | ${i.createdAt} | ${sanitizeCell(i.kind)} | ${sanitizeCell(i.target)} | ${sanitizeCell(i.instruction)} | ${i.status} |`
    )
    .join('\n');
  fs.writeFileSync(inboxPath, `${INBOX_TOP}${rows ? `${rows}\n` : ''}${INBOX_BOTTOM}`, 'utf8');
  writeLog('server.log', `Updated dashboard request ${id} -> ${status}`);
  return updated;
}

export function syncTaskToDocs(
  workspaceRoot: string,
  task: { id: string; title: string; status: string; priority: string }
): void {
  const taskPath = path.join(workspaceRoot, 'docs', 'task.md');
  if (!fs.existsSync(taskPath)) return;
  try {
    const raw = fs.readFileSync(taskPath, 'utf8').replace(/\r\n/g, '\n');
    const marker = '<!-- DASHBOARD-SYNCED-TASKS -->';
    const entryLine = `- [${task.status === 'done' ? 'x' : ' '}] **${task.id}** \`[${task.status.toUpperCase()}]\` \`[${task.priority.toUpperCase()}]\` ${sanitizeCell(task.title)}`;
    let next = raw;
    if (!next.includes(marker)) {
      next = `${next.trimEnd()}\n\n## Dashboard Synced Tasks\n\n${marker}\n${entryLine}\n`;
    } else {
      const idPattern = new RegExp(`^- \\[[ x]\\] \\*\\*${task.id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\*\\*.*$`, 'm');
      if (idPattern.test(next)) {
        next = next.replace(idPattern, entryLine);
      } else {
        next = next.replace(marker, `${marker}\n${entryLine}`);
      }
    }
    fs.writeFileSync(taskPath, next, 'utf8');
  } catch {
    // ignore if docs/task.md is not writable
  }
}

export function dispatchToLocalAgentCli(workspaceRoot: string, instruction: string): boolean {
  const cmdTemplate = process.env.AGENT_CLI_CMD?.trim();
  if (!cmdTemplate) return false;
  try {
    const parts = cmdTemplate.match(/(?:[^\s"]+|"[^"]*")+/g)?.map((p) => p.replace(/^"|"$/g, '')) ?? [];
    const bin = parts[0];
    if (!bin) return false;
    const args = [...parts.slice(1), instruction];
    const child = spawn(bin, args, {
      cwd: workspaceRoot,
      shell: false,
      detached: true,
      stdio: 'ignore',
    });
    child.unref();
    writeLog('server.log', `Dispatched to AGENT_CLI_CMD: ${instruction}`);
    return true;
  } catch (err) {
    writeLog('error.log', `AGENT_CLI_CMD dispatch failed: ${String(err)}`);
    return false;
  }
}
