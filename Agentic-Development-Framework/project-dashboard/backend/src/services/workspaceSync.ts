import fs from 'node:fs';
import path from 'node:path';
import { DbAdapter } from '../db/adapter.js';
import { writeLog } from './logger.js';
import { calculateTokenCostUsd, ModelPricingRule } from './telemetryService.js';
import { scanWorkspace, WorkspaceScanResult } from './workspaceScanner.js';

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

let inFlightSync: Promise<WorkspaceScanResult> | null = null;

export async function syncWorkspaceToDb(
  db: DbAdapter,
  explicitRoot?: string
): Promise<WorkspaceScanResult> {
  if (inFlightSync) return inFlightSync;
  inFlightSync = runSyncWorkspaceToDb(db, explicitRoot).finally(() => {
    inFlightSync = null;
  });
  return inFlightSync;
}

async function runSyncWorkspaceToDb(
  db: DbAdapter,
  explicitRoot?: string
): Promise<WorkspaceScanResult> {
  const scan = scanWorkspace(explicitRoot);
  const now = new Date().toISOString();

  // 1. Ensure primary human member exists (from git config user.name) if members table is empty
  const existingMembers = await db.query<{ id: string; name: string }>('SELECT id, name FROM members');
  let primaryMemberId = existingMembers[0]?.id;
  if (existingMembers.length === 0) {
    primaryMemberId = 'mem-lead';
    await db.execute(
      `INSERT INTO members (id, name, role, kind, status, avatar_initials, accent_color, default_tier)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        primaryMemberId,
        scan.gitUserName,
        'Project Developer',
        'human',
        'online',
        makeInitials(scan.gitUserName),
        '#a3e635',
        null,
      ]
    );
    await db.execute(
      `INSERT INTO members (id, name, role, kind, status, avatar_initials, accent_color, default_tier)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'mem-agent-sdd',
        'Agentic-Development Agent',
        'Spec & TDD Orchestrator',
        'agent',
        'online',
        'SV',
        '#34d399',
        'standard',
      ]
    );
  }

  // 2. Upsert the live workspace project
  const projectId = 'proj-workspace';
  const existingProj = await db.query<{ id: string }>('SELECT id FROM projects WHERE id = ?', [projectId]);
  if (existingProj.length === 0) {
    await db.execute(
      `INSERT INTO projects (id, name, description, repo_path, branch, tech_stack, spec_status, status, progress, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        projectId,
        scan.projectName,
        scan.description,
        scan.workspaceRoot,
        scan.gitBranch,
        JSON.stringify(scan.techStack),
        scan.specStatus,
        'active',
        scan.progress,
        now,
      ]
    );
  } else {
    await db.execute(
      `UPDATE projects
       SET name = ?, description = ?, repo_path = ?, branch = ?, tech_stack = ?, spec_status = ?, progress = ?, updated_at = ?
       WHERE id = ?`,
      [
        scan.projectName,
        scan.description,
        scan.workspaceRoot,
        scan.gitBranch,
        JSON.stringify(scan.techStack),
        scan.specStatus,
        scan.progress,
        now,
        projectId,
      ]
    );
  }

  // 2b. Keep settings.workspaceRoot aligned when stale/missing or explicitly overridden
  const settingsRows = await db.query<{ id: string; payload: string }>('SELECT id, payload FROM settings WHERE id = ?', ['default']);
  if (settingsRows.length > 0) {
    try {
      const parsed = JSON.parse(settingsRows[0].payload) as Record<string, unknown>;
      const currentRoot = typeof parsed.workspaceRoot === 'string' ? parsed.workspaceRoot : '';
      const hasExplicitOverride = Boolean(explicitRoot || process.env.SDD_WORKSPACE_ROOT);
      if (!currentRoot || !fs.existsSync(currentRoot) || (hasExplicitOverride && currentRoot !== scan.workspaceRoot)) {
        parsed.workspaceRoot = scan.workspaceRoot;
        await db.execute('UPDATE settings SET payload = ? WHERE id = ?', [JSON.stringify(parsed), 'default']);
      }
    } catch {
      // ignore malformed settings JSON
    }
  }

  // 3. Upsert real git commits into project_updates (deduplicated by commit_ref)
  const existingUpdates = await db.query<{ commit_ref: string | null }>(
    'SELECT commit_ref FROM project_updates WHERE project_id = ? AND commit_ref IS NOT NULL',
    [projectId]
  );
  const seenCommits = new Set(existingUpdates.map((u) => u.commit_ref).filter(Boolean));
  for (const commit of scan.recentCommits) {
    if (seenCommits.has(commit.hash)) continue;
    seenCommits.add(commit.hash);
    await db.execute(
      `INSERT INTO project_updates (id, project_id, author_id, update_type, summary, commit_ref, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        `upd-git-${commit.hash}`,
        projectId,
        primaryMemberId ?? 'mem-lead',
        'commit',
        commit.subject,
        commit.hash,
        commit.createdAt,
      ]
    );
  }

  // 4. Sync tasks from docs/task.md (insert new tasks; preserve manual status edits on existing ones)
  const existingTasks = await db.query<{ id: string }>('SELECT id FROM tasks');
  const existingTaskIds = new Set(existingTasks.map((t) => t.id));
  const today = now.slice(0, 10);
  for (const t of scan.tasks) {
    if (existingTaskIds.has(t.id)) continue;
    await db.execute(
      `INSERT INTO tasks (id, project_id, assignee_id, title, status, priority, due_date, estimated_tokens, tier)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [t.id, projectId, primaryMemberId ?? 'mem-lead', t.title, t.status, t.priority, today, 0, 'standard']
    );
  }

  // 5. Ingest offline-queued telemetry events from logs/telemetry.jsonl
  const jsonlPath = path.join(scan.workspaceRoot, 'logs', 'telemetry.jsonl');
  if (fs.existsSync(jsonlPath)) {
    try {
      const existingTok = await db.query<{ id: string }>('SELECT id FROM token_events');
      const seenTok = new Set(existingTok.map((r) => r.id));
      const settingsRows = await db.query<{ payload: string }>('SELECT payload FROM settings WHERE id = ?', ['default']);
      const pricing: ModelPricingRule[] = settingsRows[0]
        ? ((JSON.parse(settingsRows[0].payload).modelPricing as ModelPricingRule[]) ?? [])
        : [];
      const rawLines = fs.readFileSync(jsonlPath, 'utf8').split(/\r?\n/).filter(Boolean);
      for (const line of rawLines) {
        try {
          const ev = JSON.parse(line) as Record<string, unknown>;
          const id = String(ev.id ?? '');
          if (!id || seenTok.has(id)) continue;
          seenTok.add(id);
          const inputTokens = Number(ev.inputTokens ?? 0);
          const outputTokens = Number(ev.outputTokens ?? 0);
          const cachedTokens = Number(ev.cachedTokens ?? 0);
          const model = String(ev.model ?? 'gemini-3.0-flash');
          const rule = pricing.find((p) => p.model === model);
          const costUsd = calculateTokenCostUsd(inputTokens, outputTokens, cachedTokens, rule);
          await db.execute(
            `INSERT INTO token_events (id, project_id, task_id, member_id, model, tier, command, input_tokens, output_tokens, cached_tokens, cost_usd, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              id,
              projectId,
              ev.taskId ? String(ev.taskId) : null,
              primaryMemberId ?? 'mem-lead',
              model,
              String(ev.tier ?? 'standard'),
              String(ev.command ?? '/implement-ca-agent'),
              inputTokens,
              outputTokens,
              cachedTokens,
              costUsd,
              String(ev.createdAt ?? now),
            ]
          );
        } catch {
          // skip malformed jsonl line
        }
      }
    } catch {
      // ignore jsonl read error
    }
  }

  writeLog('server.log', `Synced workspace ${scan.workspaceRoot} (${scan.features.length} specs, ${scan.recentCommits.length} commits)`);
  return scan;
}

export type WorkspaceChangeListener = (reason: string) => void;

export function startWorkspaceWatcher(
  workspaceRoot: string,
  onChange: WorkspaceChangeListener
): () => void {
  if (process.env.DISABLE_WORKSPACE_WATCHER === '1') {
    return () => {};
  }
  const watchers: fs.FSWatcher[] = [];
  let timer: NodeJS.Timeout | null = null;

  const trigger = (reason: string) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      onChange(reason);
    }, 800);
  };

  const normalizedRoot = path.resolve(workspaceRoot);
  const watchTargets = [
    path.join(normalizedRoot, 'docs'),
    path.join(normalizedRoot, 'docs', 'agents'),
    path.join(normalizedRoot, 'docs', 'features'),
    path.join(normalizedRoot, 'docs', 'adrs'),
    path.join(normalizedRoot, 'docs', 'changes'),
    path.join(normalizedRoot, 'docs', 'approvals'),
    path.join(normalizedRoot, '.agents', 'commands'),
    path.join(normalizedRoot, 'logs'),
    path.join(normalizedRoot, '.git', 'logs'),
  ];

  for (const target of watchTargets) {
    if (!fs.existsSync(target)) continue;
    try {
      const w = fs.watch(target, { persistent: false }, (_event, filename) => {
        trigger(`${path.basename(target)}/${filename ?? ''}`);
      });
      watchers.push(w);
    } catch {
      // Ignore unsupported watch targets on certain filesystems
    }
  }

  return () => {
    if (timer) clearTimeout(timer);
    for (const w of watchers) {
      try {
        w.close();
      } catch {
        // ignore
      }
    }
  };
}
