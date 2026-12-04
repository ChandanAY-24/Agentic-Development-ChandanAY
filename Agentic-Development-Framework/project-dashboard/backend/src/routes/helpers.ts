import { FastifyInstance } from 'fastify';
import { DbAdapter } from '../db/adapter.js';
import { DEFAULT_SETTINGS } from '../db/seed.js';
import { parseProvider } from '../services/meetingProviders.js';
import { ChatEnginePreference } from '../services/chatOrchestrator.js';
import { WorkspaceScanResult } from '../services/workspaceScanner.js';
import { syncWorkspaceToDb } from '../services/workspaceSync.js';

export interface RouteContext {
  db: DbAdapter;
  broadcast: (event: string, data: Record<string, unknown>) => void;
  attachWatcher: () => Promise<void>;
}

export type RouteRegistrar = (app: FastifyInstance, ctx: RouteContext) => void;

export function parseJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string') return (raw as T) ?? fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 12)}`;
}

export function finiteNumber(value: unknown, fallback = 0): number {
  const num = Number(value ?? fallback);
  return Number.isFinite(num) ? num : fallback;
}

export function asBody(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
}

export async function getSettings(db: DbAdapter): Promise<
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

export async function resolveDefaultProjectId(db: DbAdapter): Promise<string> {
  const rows = await db.query<{ id: string }>('SELECT id FROM projects ORDER BY updated_at DESC LIMIT 1');
  return rows[0]?.id ?? 'proj-workspace';
}

export async function resolveDefaultMemberId(db: DbAdapter): Promise<string> {
  const rows = await db.query<{ id: string }>('SELECT id FROM members LIMIT 1');
  return rows[0]?.id ?? 'mem-lead';
}

export function mapMeetingRow(m: Record<string, unknown>) {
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

export async function buildBootstrapPayload(db: DbAdapter, scan?: WorkspaceScanResult) {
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
