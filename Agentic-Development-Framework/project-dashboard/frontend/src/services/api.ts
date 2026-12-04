import {
  ChatContextSummary,
  ChatEnginePreference,
  ChatMessage,
  DashboardInboxItem,
  IntentGatePayload,
  Meeting,
  MeetingProvider,
  MeetingProviderStatus,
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
const API_TOKEN_KEY = 'sdd.dashboard_api_token';

export function getStoredApiToken(): string {
  try {
    return localStorage.getItem(API_TOKEN_KEY) ?? '';
  } catch {
    return '';
  }
}

export function setStoredApiToken(token: string): void {
  try {
    if (token.trim()) {
      localStorage.setItem(API_TOKEN_KEY, token.trim());
    } else {
      localStorage.removeItem(API_TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getStoredApiToken();
  const headers: Record<string, string> = {
    ...(init?.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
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
  getHealth: () =>
    request<{ ok: boolean; dbProvider: string; latencyMs: number; authRequired?: boolean; timestamp: string }>('/health'),
  getBootstrap: () => request<WorkspaceSnapshot>('/bootstrap'),
  syncWorkspace: () => request<WorkspaceSnapshot>('/workspace/sync', { method: 'POST' }),
  resetWorkspace: () => request<WorkspaceSnapshot>('/workspace/reset', { method: 'POST' }),
  runWorkspaceCheck: () => request<WorkspaceCheckResult>('/workspace/check', { method: 'POST' }),
  getWorkspaceDoc: (relPath: string) =>
    request<{ path: string; content: string; bytes: number; updatedAt: string }>(
      `/workspace/doc?path=${encodeURIComponent(relPath)}`
    ),
  updateFeatureStatus: (id: string, status: string) =>
    request<{ id: string; status: string; updatedAt: string }>(`/workspace/features/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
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
  deleteProject: (projectId: string) =>
    request<{ ok: boolean; id: string }>(`/projects/${projectId}`, { method: 'DELETE' }),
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
  deleteTask: (taskId: string) =>
    request<{ ok: boolean; id: string }>(`/tasks/${taskId}`, { method: 'DELETE' }),
  getMeetingProviders: () =>
    request<{ meetingsEnabled: boolean; customMeetBaseUrl: string; providers: MeetingProviderStatus[] }>(
      '/meetings/providers'
    ),
  createMeeting: (payload: Omit<Meeting, 'id'> & { autoProvision?: boolean }) =>
    request<Meeting>('/meetings', { method: 'POST', body: JSON.stringify(payload) }),
  provisionMeeting: (meetingId: string, payload?: { provider?: MeetingProvider; presentationMode?: boolean }) =>
    request<Meeting>(`/meetings/${meetingId}/provision`, {
      method: 'POST',
      body: JSON.stringify(payload ?? {}),
    }),
  updateMeeting: (
    meetingId: string,
    payload: Partial<
      Pick<
        Meeting,
        | 'status'
        | 'actionItems'
        | 'completedActionItems'
        | 'provider'
        | 'meetingUrl'
        | 'externalMeetingId'
        | 'passcode'
        | 'locationLabel'
        | 'recordingUrl'
        | 'embeddable'
        | 'presentationMode'
      >
    >
  ) => request<Meeting>(`/meetings/${meetingId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteMeeting: (meetingId: string) =>
    request<{ ok: boolean; id: string }>(`/meetings/${meetingId}`, { method: 'DELETE' }),
  postChatMessage: (payload: Omit<ChatMessage, 'id' | 'createdAt'> & { projectRoot?: string; engineMode?: ChatEnginePreference; includeLogs?: boolean }) =>
    request<ChatMessage & { reply?: ChatMessage | null }>('/chat', { method: 'POST', body: JSON.stringify(payload) }),
  confirmChatIntent: (payload: { messageId: string; optionId: string; projectRoot?: string }) =>
    request<{ ok: boolean; intentGate: IntentGatePayload; reply?: ChatMessage }>('/chat/intent-confirm', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  fetchChatContext: (projectRoot?: string) =>
    request<ChatContextSummary>(
      projectRoot ? `/chat/context?projectRoot=${encodeURIComponent(projectRoot)}` : '/chat/context'
    ),
  fetchWorkspaceFile: (path: string, line?: number, projectRoot?: string) => {
    const params = new URLSearchParams({ path });
    if (line) params.set('line', String(line));
    if (projectRoot) params.set('projectRoot', projectRoot);
    return request<{
      path: string;
      focusLine: number;
      startLine: number;
      endLine: number;
      totalLines: number;
      content: string;
    }>(`/workspace/file?${params.toString()}`);
  },
  clearChat: () => request<{ ok: boolean }>('/chat', { method: 'DELETE' }),
  createTeamBoard: (payload: Omit<TeamBoard, 'id'>) =>
    request<TeamBoard>('/boards', { method: 'POST', body: JSON.stringify(payload) }),
  updateTeamBoard: (boardId: string, payload: Partial<Omit<TeamBoard, 'id'>>) =>
    request<TeamBoard>(`/boards/${boardId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteTeamBoard: (boardId: string) =>
    request<{ ok: boolean; id: string }>(`/boards/${boardId}`, { method: 'DELETE' }),
  createMember: (payload: Pick<Member, 'name' | 'role' | 'kind' | 'accentColor' | 'defaultTier'>) =>
    request<Member>('/members', { method: 'POST', body: JSON.stringify(payload) }),
  updateMember: (memberId: string, payload: Partial<Pick<Member, 'status' | 'role' | 'defaultTier'>>) =>
    request<Member>(`/members/${memberId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteMember: (memberId: string) =>
    request<{ ok: boolean; id: string }>(`/members/${memberId}`, { method: 'DELETE' }),
  logTokenEvent: (payload: Omit<TokenEvent, 'id' | 'costUsd' | 'createdAt'>) =>
    request<TokenEvent>('/telemetry/events', { method: 'POST', body: JSON.stringify(payload) }),
  updateSettings: (payload: WorkspaceSettings) =>
    request<WorkspaceSettings>('/settings', { method: 'PUT', body: JSON.stringify(payload) }),
  testDbConnection: (dbProvider: string, databaseUrl: string) =>
    request<{ ok: boolean; provider: string; latencyMs: number; message?: string }>(
      '/settings/test-db',
      { method: 'POST', body: JSON.stringify({ dbProvider, databaseUrl }) }
    ),
  resolveSkills: (params: { command?: string; team?: string; domain?: string; track?: string; fde?: boolean }) => {
    const qs = new URLSearchParams();
    if (params.command) qs.set('command', params.command);
    if (params.team) qs.set('team', params.team);
    if (params.domain) qs.set('domain', params.domain);
    if (params.track) qs.set('track', params.track);
    if (params.fde) qs.set('fde', '1');
    return request<SkillResolutionResult>(`/workspace/skills?${qs.toString()}`);
  },
};
