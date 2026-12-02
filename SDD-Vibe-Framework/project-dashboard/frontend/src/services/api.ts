import {
  ChatMessage,
  DashboardInboxItem,
  Meeting,
  Member,
  Project,
  ProjectUpdate,
  SkillResolutionResult,
  Task,
  TaskStatus,
  TeamBoard,
  TokenEvent,
  WorkspaceCheckResult,
  WorkspaceSettings,
  WorkspaceSnapshot,
} from '../types';

const API_BASE = '/api/v1';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    ...(init?.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...((init?.headers as Record<string, string>) ?? {}),
  };
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getBootstrap: () => request<WorkspaceSnapshot>('/bootstrap'),
  syncWorkspace: () => request<WorkspaceSnapshot>('/workspace/sync', { method: 'POST' }),
  resetWorkspace: () => request<WorkspaceSnapshot>('/workspace/reset', { method: 'POST' }),
  runWorkspaceCheck: () => request<WorkspaceCheckResult>('/workspace/check', { method: 'POST' }),
  dispatchToAgent: (payload: { kind?: string; target?: string; instruction: string }) =>
    request<{ item: DashboardInboxItem | null; cliTriggered: boolean }>('/agent/dispatch', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateInboxStatus: (id: string, status: DashboardInboxItem['status']) =>
    request<DashboardInboxItem>(`/agent/inbox/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    }),
  createProject: (payload: Omit<Project, 'id' | 'updatedAt'>) =>
    request<Project>('/projects', { method: 'POST', body: JSON.stringify(payload) }),
  updateProject: (projectId: string, payload: Partial<Pick<Project, 'status' | 'progress' | 'branch' | 'specStatus'>>) =>
    request<Project>(`/projects/${projectId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  addProjectUpdate: (projectId: string, payload: Omit<ProjectUpdate, 'id' | 'projectId' | 'createdAt'>) =>
    request<ProjectUpdate>(`/projects/${projectId}/updates`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  createTask: (payload: Omit<Task, 'id'>) =>
    request<Task>('/tasks', { method: 'POST', body: JSON.stringify(payload) }),
  updateTaskStatus: (taskId: string, status: TaskStatus) =>
    request<Task>(`/tasks/${taskId}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  updateTask: (taskId: string, payload: Partial<Pick<Task, 'status' | 'dueDate' | 'priority' | 'assigneeId'>>) =>
    request<Task>(`/tasks/${taskId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  createMeeting: (payload: Omit<Meeting, 'id'>) =>
    request<Meeting>('/meetings', { method: 'POST', body: JSON.stringify(payload) }),
  updateMeeting: (
    meetingId: string,
    payload: Partial<Pick<Meeting, 'status' | 'actionItems' | 'completedActionItems'>>
  ) => request<Meeting>(`/meetings/${meetingId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  postChatMessage: (payload: Omit<ChatMessage, 'id' | 'createdAt'>) =>
    request<ChatMessage & { reply?: ChatMessage | null }>('/chat', { method: 'POST', body: JSON.stringify(payload) }),
  clearChat: () => request<{ ok: boolean }>('/chat', { method: 'DELETE' }),
  createTeamBoard: (payload: Omit<TeamBoard, 'id'>) =>
    request<TeamBoard>('/boards', { method: 'POST', body: JSON.stringify(payload) }),
  createMember: (payload: Pick<Member, 'name' | 'role' | 'kind' | 'accentColor' | 'defaultTier'>) =>
    request<Member>('/members', { method: 'POST', body: JSON.stringify(payload) }),
  logTokenEvent: (payload: Omit<TokenEvent, 'id' | 'costUsd' | 'createdAt'>) =>
    request<TokenEvent>('/telemetry/events', { method: 'POST', body: JSON.stringify(payload) }),
  updateSettings: (payload: WorkspaceSettings) =>
    request<WorkspaceSettings>('/settings', { method: 'PUT', body: JSON.stringify(payload) }),
  testDbConnection: (dbProvider: string, databaseUrl: string) =>
    request<{ ok: boolean; provider: string; latencyMs: number; message?: string }>(
      '/settings/test-db',
      { method: 'POST', body: JSON.stringify({ dbProvider, databaseUrl }) }
    ),
  resolveSkills: (params: { command?: string; team?: string; track?: string; fde?: boolean }) => {
    const qs = new URLSearchParams();
    if (params.command) qs.set('command', params.command);
    if (params.team) qs.set('team', params.team);
    if (params.track) qs.set('track', params.track);
    if (params.fde) qs.set('fde', '1');
    return request<SkillResolutionResult>(`/workspace/skills?${qs.toString()}`);
  },
};
