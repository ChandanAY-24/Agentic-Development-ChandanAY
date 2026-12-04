import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { EMPTY_SNAPSHOT } from '../data/seed';
import { api, getStoredApiToken, setStoredApiToken } from '../services/api';
import {
  ChatEnginePreference,
  ChatMessage,
  Meeting,
  MeetingProvider,
  Member,
  Project,
  ProjectUpdate,
  Task,
  TaskStatus,
  TeamBoard,
  TokenEvent,
  UndoToastState,
  WorkspaceSettings,
  WorkspaceSnapshot,
} from '../types';

export interface TelemetryTotals {
  totalTokens: number;
  totalCostUsd: number;
  leanTokens: number;
  standardTokens: number;
  fullTokens: number;
  leanPct: number;
  budgetUsedPct: number;
}

interface WorkspaceContextValue {
  snapshot: WorkspaceSnapshot;
  loading: boolean;
  backendOnline: boolean;
  telemetryTotals: TelemetryTotals;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  chatMessages: ChatMessage[];
  typingMember: string | null;
  teamBoards: TeamBoard[];
  undoToast: UndoToastState | null;
  dismissUndo: () => void;
  errorToast: string | null;
  dismissError: () => void;
  isSignedIn: boolean;
  authRequired: boolean;
  signIn: (email?: string, apiToken?: string) => void;
  signOut: () => void;
  refresh: () => Promise<void>;
  syncWorkspace: () => Promise<void>;
  createProject: (payload: Omit<Project, 'id' | 'updatedAt'>) => Promise<void>;
  updateProject: (projectId: string, patch: Partial<Pick<Project, 'status' | 'progress' | 'branch' | 'specStatus'>>) => Promise<void>;
  deleteProject: (projectId: string) => Promise<void>;
  addProjectUpdate: (projectId: string, payload: Omit<ProjectUpdate, 'id' | 'projectId' | 'createdAt'>) => Promise<void>;
  createTask: (payload: Omit<Task, 'id'>) => Promise<void>;
  moveTaskStatus: (taskId: string, status: TaskStatus) => Promise<void>;
  rescheduleTask: (taskId: string, dueDate: string, label?: string) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  createMeeting: (payload: Omit<Meeting, 'id'> & { autoProvision?: boolean }) => Promise<void>;
  updateMeeting: (
    meetingId: string,
    patch: Partial<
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
  ) => Promise<void>;
  provisionMeeting: (meetingId: string, provider?: MeetingProvider, presentationMode?: boolean) => Promise<void>;
  deleteMeeting: (meetingId: string) => Promise<void>;
  toggleMeetingsEnabled: (enabled: boolean) => Promise<void>;
  toggleMeetingActionItem: (meetingId: string, index: number) => void;
  logTokenEvent: (payload: Omit<TokenEvent, 'id' | 'costUsd' | 'createdAt'>) => Promise<void>;
  updateSettings: (settings: WorkspaceSettings) => Promise<void>;
  sendChatMessage: (
    content: string,
    options?: { projectRoot?: string; engineMode?: ChatEnginePreference; includeLogs?: boolean; threadId?: string }
  ) => Promise<void>;
  confirmChatIntent: (messageId: string, optionId: string, projectRoot?: string) => Promise<void>;
  clearChat: () => Promise<void>;
  createTeamBoard: (payload: Omit<TeamBoard, 'id'>) => Promise<TeamBoard>;
  updateTeamBoard: (boardId: string, patch: Partial<Omit<TeamBoard, 'id'>>) => Promise<void>;
  deleteTeamBoard: (boardId: string) => Promise<void>;
  createMember: (payload: Pick<Member, 'name' | 'role' | 'kind' | 'accentColor' | 'defaultTier'>) => Promise<void>;
  updateMember: (memberId: string, patch: Partial<Pick<Member, 'status' | 'role' | 'defaultTier'>>) => Promise<void>;
  deleteMember: (memberId: string) => Promise<void>;
  updateFeatureStatus: (featureId: string, status: string) => Promise<void>;
  logTrackedTime: (projectId: string, seconds: number, taskTitle?: string) => void;
  trackerRunning: boolean;
  trackerSeconds: number;
  trackerTaskId: string;
  setTrackerTaskId: (taskId: string) => void;
  toggleTracker: () => void;
  stopAndLogTracker: () => void;
  resetWorkspaceData: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

const STATUS_LABELS: Record<TaskStatus, string> = {
  backlog: 'To do',
  in_progress: 'In progress',
  review: 'In review',
  done: 'Done',
};

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot>(EMPTY_SNAPSHOT);
  const [loading, setLoading] = useState(true);
  const [backendOnline, setBackendOnline] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [typingMember] = useState<string | null>(null);
  const [teamBoards, setTeamBoards] = useState<TeamBoard[]>([]);
  const [undoToast, setUndoToast] = useState<UndoToastState | null>(null);
  const [errorToast, setErrorToast] = useState<string | null>(null);
  const [authRequired, setAuthRequired] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState<boolean>(() => {
    try {
      return localStorage.getItem('tandeo.signed_in') !== 'false';
    } catch {
      return true;
    }
  });

  const [trackerMeta, setTrackerMeta] = useState<{
    running: boolean;
    startedAtMs: number | null;
    accumulatedSec: number;
    taskId: string;
  }>(() => {
    try {
      const raw = localStorage.getItem('tandeo.time_tracker');
      if (raw) {
        const parsed = JSON.parse(raw) as {
          running?: boolean;
          startedAtMs?: number | null;
          accumulatedSec?: number;
          taskId?: string;
        };
        return {
          running: Boolean(parsed.running),
          startedAtMs: typeof parsed.startedAtMs === 'number' ? parsed.startedAtMs : null,
          accumulatedSec: Number(parsed.accumulatedSec ?? 0),
          taskId: String(parsed.taskId ?? ''),
        };
      }
    } catch {
      // ignore storage errors
    }
    return { running: false, startedAtMs: null, accumulatedSec: 0, taskId: '' };
  });
  const [trackerNowMs, setTrackerNowMs] = useState(() => Date.now());

  useEffect(() => {
    try {
      localStorage.setItem('tandeo.time_tracker', JSON.stringify(trackerMeta));
    } catch {
      // ignore storage errors
    }
  }, [trackerMeta]);

  useEffect(() => {
    if (!trackerMeta.running) return;
    const id = window.setInterval(() => setTrackerNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [trackerMeta.running]);

  useEffect(() => {
    if (!trackerMeta.taskId && snapshot.tasks[0]?.id) {
      setTrackerMeta((prev) => (prev.taskId ? prev : { ...prev, taskId: snapshot.tasks[0].id }));
    }
  }, [trackerMeta.taskId, snapshot.tasks]);

  const trackerSeconds = useMemo(() => {
    if (!trackerMeta.running || trackerMeta.startedAtMs === null) {
      return trackerMeta.accumulatedSec;
    }
    const delta = Math.max(0, Math.floor((trackerNowMs - trackerMeta.startedAtMs) / 1000));
    return trackerMeta.accumulatedSec + delta;
  }, [trackerMeta, trackerNowMs]);

  const showUndo = useCallback((message: string, onUndo: () => void) => {
    const id = `undo-${Date.now()}`;
    setUndoToast({ id, message, onUndo });
    window.setTimeout(() => {
      setUndoToast((cur) => (cur?.id === id ? null : cur));
    }, 6000);
  }, []);

  const dismissUndo = useCallback(() => setUndoToast(null), []);
  const dismissError = useCallback(() => setErrorToast(null), []);

  const reportError = useCallback((err: unknown, fallback = 'Request failed') => {
    const msg = err instanceof Error ? err.message : fallback;
    setErrorToast(msg.slice(0, 140));
    window.setTimeout(() => {
      setErrorToast((cur) => (cur === msg.slice(0, 140) ? null : cur));
    }, 5000);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const health = await api.getHealth().catch(() => null);
      if (health?.authRequired) {
        setAuthRequired(true);
        if (!getStoredApiToken()) {
          setIsSignedIn(false);
          setBackendOnline(true);
          return;
        }
      } else if (health) {
        setAuthRequired(false);
      }
      const data = await api.getBootstrap();
      setSnapshot(data);
      setChatMessages(data.chatMessages ?? []);
      setTeamBoards(data.teamBoards ?? []);
      setBackendOnline(true);
    } catch {
      setBackendOnline(false);
    } finally {
      setLoading(false);
    }
  }, []);

  const syncWorkspace = useCallback(async () => {
    try {
      const data = await api.syncWorkspace();
      setSnapshot(data);
      setChatMessages(data.chatMessages ?? []);
      setTeamBoards(data.teamBoards ?? []);
      setBackendOnline(true);
    } catch {
      setBackendOnline(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    let es: EventSource | null = null;
    try {
      es = new EventSource('/api/v1/workspace/events');
      es.addEventListener('workspace-updated', () => {
        setBackendOnline(true);
        void refresh();
      });
      es.onerror = () => {
        setBackendOnline(false);
      };
    } catch {
      // SSE unavailable
    }
    return () => {
      if (es) es.close();
    };
  }, [refresh]);

  const telemetryTotals = useMemo<TelemetryTotals>(() => {
    let totalTokens = 0;
    let totalCostUsd = 0;
    let leanTokens = 0;
    let standardTokens = 0;
    let fullTokens = 0;

    for (const ev of snapshot.tokenEvents) {
      const sum = ev.inputTokens + ev.outputTokens;
      totalTokens += sum;
      totalCostUsd += ev.costUsd;
      if (ev.tier === 'lean') leanTokens += sum;
      else if (ev.tier === 'standard') standardTokens += sum;
      else fullTokens += sum;
    }

    const leanPct = totalTokens > 0 ? Math.round((leanTokens / totalTokens) * 100) : 0;
    const budget = snapshot.settings.dailyTokenBudget || 250000;
    const budgetUsedPct = Math.min(100, Math.round((totalTokens / budget) * 100));

    return {
      totalTokens,
      totalCostUsd: Number(totalCostUsd.toFixed(4)),
      leanTokens,
      standardTokens,
      fullTokens,
      leanPct,
      budgetUsedPct,
    };
  }, [snapshot.tokenEvents, snapshot.settings.dailyTokenBudget]);

  const createProject = async (payload: Omit<Project, 'id' | 'updatedAt'>) => {
    const temp: Project = {
      ...payload,
      id: `proj-${Date.now()}`,
      updatedAt: new Date().toISOString(),
    };
    setSnapshot((prev) => ({ ...prev, projects: [temp, ...prev.projects] }));
    if (backendOnline) {
      try {
        const created = await api.createProject(payload);
        setSnapshot((prev) => ({
          ...prev,
          projects: prev.projects.map((p) => (p.id === temp.id ? created : p)),
        }));
      } catch (err) {
        setSnapshot((prev) => ({
          ...prev,
          projects: prev.projects.filter((p) => p.id !== temp.id),
        }));
        reportError(err, 'Failed to create project');
        throw err;
      }
    }
  };

  const updateProject = async (
    projectId: string,
    patch: Partial<Pick<Project, 'status' | 'progress' | 'branch' | 'specStatus'>>
  ) => {
    const previous = snapshot.projects.find((p) => p.id === projectId);
    setSnapshot((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p
      ),
    }));
    if (backendOnline) {
      try {
        await api.updateProject(projectId, patch);
      } catch (err) {
        if (previous) {
          setSnapshot((prev) => ({
            ...prev,
            projects: prev.projects.map((p) => (p.id === projectId ? previous : p)),
          }));
        }
        reportError(err, 'Failed to update project');
        throw err;
      }
    }
  };

  const addProjectUpdate = async (
    projectId: string,
    payload: Omit<ProjectUpdate, 'id' | 'projectId' | 'createdAt'>
  ) => {
    const temp: ProjectUpdate = {
      ...payload,
      id: `upd-${Date.now()}`,
      projectId,
      createdAt: new Date().toISOString(),
    };
    setSnapshot((prev) => ({ ...prev, updates: [temp, ...prev.updates] }));
    if (backendOnline) {
      const created = await api.addProjectUpdate(projectId, payload);
      setSnapshot((prev) => ({
        ...prev,
        updates: prev.updates.map((u) => (u.id === temp.id ? created : u)),
      }));
    }
  };

  const createTask = async (payload: Omit<Task, 'id'>) => {
    const temp: Task = { ...payload, id: `task-${Date.now()}` };
    setSnapshot((prev) => ({ ...prev, tasks: [temp, ...prev.tasks] }));
    if (backendOnline) {
      const created = await api.createTask(payload);
      setSnapshot((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === temp.id ? created : t)),
      }));
    }
  };

  const moveTaskStatus = async (taskId: string, status: TaskStatus) => {
    const current = snapshot.tasks.find((t) => t.id === taskId);
    if (!current || current.status === status) return;
    const prevStatus = current.status;

    setSnapshot((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, status } : t)),
    }));
    if (backendOnline) {
      try {
        await api.updateTaskStatus(taskId, status);
      } catch (err) {
        setSnapshot((prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, status: prevStatus } : t)),
        }));
        reportError(err, 'Failed to update task status');
        return;
      }
    }

    showUndo(`${current.title} → ${STATUS_LABELS[status]}`, () => {
      setSnapshot((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, status: prevStatus } : t)),
      }));
      if (backendOnline) {
        void api.updateTaskStatus(taskId, prevStatus).catch((err) => reportError(err, 'Failed to undo task status'));
      }
      setUndoToast(null);
    });
  };

  const rescheduleTask = async (taskId: string, dueDate: string, label?: string) => {
    const current = snapshot.tasks.find((t) => t.id === taskId);
    if (!current || current.dueDate === dueDate) return;
    const prevDate = current.dueDate;

    setSnapshot((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, dueDate } : t)),
    }));
    if (backendOnline) {
      await api.updateTask(taskId, { dueDate }).catch(() => {});
    }

    showUndo(`${current.title} moved ${label ?? `to ${dueDate}`}`, () => {
      setSnapshot((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, dueDate: prevDate } : t)),
      }));
      if (backendOnline) {
        void api.updateTask(taskId, { dueDate: prevDate }).catch(() => {});
      }
      setUndoToast(null);
    });
  };

  const createMeeting = async (payload: Omit<Meeting, 'id'> & { autoProvision?: boolean }) => {
    const temp: Meeting = { ...payload, id: `meet-${Date.now()}` };
    setSnapshot((prev) => ({ ...prev, meetings: [...prev.meetings, temp] }));
    if (backendOnline) {
      try {
        const created = await api.createMeeting(payload);
        setSnapshot((prev) => ({
          ...prev,
          meetings: prev.meetings.map((m) => (m.id === temp.id ? created : m)),
        }));
      } catch (err) {
        setSnapshot((prev) => ({
          ...prev,
          meetings: prev.meetings.filter((m) => m.id !== temp.id),
        }));
        reportError(err, 'Failed to create meeting');
        throw err;
      }
    }
  };

  const updateMeeting = async (
    meetingId: string,
    patch: Partial<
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
  ) => {
    const prevMeeting = snapshot.meetings.find((m) => m.id === meetingId);
    setSnapshot((prev) => ({
      ...prev,
      meetings: prev.meetings.map((m) => (m.id === meetingId ? { ...m, ...patch } : m)),
    }));
    if (backendOnline) {
      try {
        const updated = await api.updateMeeting(meetingId, patch);
        setSnapshot((prev) => ({
          ...prev,
          meetings: prev.meetings.map((m) => (m.id === meetingId ? updated : m)),
        }));
      } catch (err) {
        if (prevMeeting) {
          setSnapshot((prev) => ({
            ...prev,
            meetings: prev.meetings.map((m) => (m.id === meetingId ? prevMeeting : m)),
          }));
        }
        reportError(err, 'Failed to update meeting');
        throw err;
      }
    }
  };

  const provisionMeeting = async (meetingId: string, provider?: MeetingProvider, presentationMode?: boolean) => {
    if (!backendOnline) return;
    try {
      const updated = await api.provisionMeeting(meetingId, { provider, presentationMode });
      setSnapshot((prev) => ({
        ...prev,
        meetings: prev.meetings.map((m) => (m.id === meetingId ? updated : m)),
      }));
    } catch (err) {
      reportError(err, 'Failed to provision meeting link');
      throw err;
    }
  };

  const toggleMeetingsEnabled = async (enabled: boolean) => {
    const nextSettings = { ...snapshot.settings, meetingsEnabled: enabled };
    await updateSettings(nextSettings);
  };

  const toggleMeetingActionItem = (meetingId: string, index: number) => {
    const meeting = snapshot.meetings.find((m) => m.id === meetingId);
    if (!meeting) return;
    const prevCompleted = meeting.completedActionItems ?? [];
    const nextCompleted = prevCompleted.includes(index)
      ? prevCompleted.filter((i) => i !== index)
      : [...prevCompleted, index];

    setSnapshot((prev) => ({
      ...prev,
      meetings: prev.meetings.map((m) =>
        m.id === meetingId ? { ...m, completedActionItems: nextCompleted } : m
      ),
    }));

    if (backendOnline) {
      void api.updateMeeting(meetingId, { completedActionItems: nextCompleted }).catch((err) => {
        setSnapshot((prev) => ({
          ...prev,
          meetings: prev.meetings.map((m) =>
            m.id === meetingId ? { ...m, completedActionItems: prevCompleted } : m
          ),
        }));
        reportError(err, 'Failed to save action item');
      });
    }
  };

  const logTokenEvent = async (payload: Omit<TokenEvent, 'id' | 'costUsd' | 'createdAt'>) => {
    const rule = snapshot.settings.modelPricing.find((p) => p.model === payload.model);
    const costUsd = rule
      ? (payload.inputTokens / 1e6) * rule.inputPer1M +
        (payload.outputTokens / 1e6) * rule.outputPer1M +
        (payload.cachedTokens / 1e6) * rule.cachedPer1M
      : 0.01;
    const temp: TokenEvent = {
      ...payload,
      id: `tok-${Date.now()}`,
      costUsd: Number(costUsd.toFixed(6)),
      createdAt: new Date().toISOString(),
    };
    setSnapshot((prev) => ({ ...prev, tokenEvents: [temp, ...prev.tokenEvents] }));
    if (backendOnline) {
      const created = await api.logTokenEvent(payload);
      setSnapshot((prev) => ({
        ...prev,
        tokenEvents: prev.tokenEvents.map((e) => (e.id === temp.id ? created : e)),
      }));
    }
  };

  const updateSettings = async (settings: WorkspaceSettings) => {
    setSnapshot((prev) => ({ ...prev, settings }));
    if (backendOnline) {
      await api.updateSettings(settings);
      await refresh();
    }
  };

  const sendChatMessage = async (
    content: string,
    options?: { projectRoot?: string; engineMode?: ChatEnginePreference; includeLogs?: boolean; threadId?: string }
  ) => {
    const trimmed = content.trim();
    if (!trimmed) return;
    const senderId = snapshot.members.find((m) => m.kind === 'human')?.id ?? snapshot.members[0]?.id ?? 'mem-lead';
    const tempId = `chat-${Date.now()}`;
    const msg: ChatMessage = {
      id: tempId,
      senderId,
      content: trimmed,
      kind: 'text',
      threadId: options?.threadId ?? 'main',
      createdAt: new Date().toISOString(),
    };
    setChatMessages((prev) => [...prev, msg]);
    if (backendOnline) {
      try {
        const res = await api.postChatMessage({
          senderId,
          content: trimmed,
          kind: 'text',
          durationSec: 0,
          threadId: options?.threadId ?? 'main',
          projectRoot: options?.projectRoot,
          engineMode: options?.engineMode,
          includeLogs: options?.includeLogs,
        });
        setChatMessages((prev) => {
          const updated = prev.map((m) => (m.id === tempId ? { ...m, id: res.id, createdAt: res.createdAt } : m));
          if (res.reply && !updated.some((m) => m.id === res.reply!.id)) {
            return [...updated, res.reply];
          }
          return updated;
        });
        if (trimmed.startsWith('/task') || trimmed.startsWith('/sync') || trimmed.startsWith('/develop')) {
          void refresh();
        }
      } catch {
        // keep optimistic local message if request fails
      }
    }
  };

  const confirmChatIntent = async (messageId: string, optionId: string, projectRoot?: string) => {
    if (!backendOnline) return;
    try {
      const res = await api.confirmChatIntent({ messageId, optionId, projectRoot });
      setChatMessages((prev) => {
        const next = prev.map((m) => (m.id === messageId ? { ...m, intentGate: res.intentGate } : m));
        if (res.reply && !next.some((m) => m.id === res.reply!.id)) {
          return [...next, res.reply];
        }
        return next;
      });
      void refresh();
    } catch {
      // ignore if backend fails
    }
  };

  const clearChat = async () => {
    setChatMessages([]);
    if (backendOnline) {
      await api.clearChat().catch(() => {});
    }
  };

  const createTeamBoard = async (payload: Omit<TeamBoard, 'id'>): Promise<TeamBoard> => {
    const temp: TeamBoard = { ...payload, id: `board-${Date.now()}` };
    setTeamBoards((prev) => [...prev, temp]);
    if (backendOnline) {
      try {
        const created = await api.createTeamBoard(payload);
        setTeamBoards((prev) => prev.map((b) => (b.id === temp.id ? created : b)));
        return created;
      } catch (err) {
        reportError(err, 'Failed to create board');
      }
    }
    return temp;
  };

  const updateTeamBoard = async (boardId: string, patch: Partial<Omit<TeamBoard, 'id'>>) => {
    setTeamBoards((prev) => prev.map((b) => (b.id === boardId ? { ...b, ...patch } : b)));
    if (backendOnline) {
      try {
        const updated = await api.updateTeamBoard(boardId, patch);
        setTeamBoards((prev) => prev.map((b) => (b.id === boardId ? updated : b)));
      } catch (err) {
        reportError(err, 'Failed to update board');
        void refresh();
      }
    }
  };

  const deleteTeamBoard = async (boardId: string) => {
    setTeamBoards((prev) => prev.filter((b) => b.id !== boardId));
    if (backendOnline) {
      try {
        await api.deleteTeamBoard(boardId);
      } catch (err) {
        reportError(err, 'Failed to delete board');
        void refresh();
      }
    }
  };

  const deleteProject = async (projectId: string) => {
    setSnapshot((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== projectId),
      tasks: prev.tasks.filter((t) => t.projectId !== projectId),
      updates: prev.updates.filter((u) => u.projectId !== projectId),
    }));
    if (backendOnline) {
      try {
        await api.deleteProject(projectId);
      } catch (err) {
        reportError(err, 'Failed to delete project');
        void refresh();
      }
    }
  };

  const deleteTask = async (taskId: string) => {
    setSnapshot((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
    if (backendOnline) {
      try {
        await api.deleteTask(taskId);
      } catch (err) {
        reportError(err, 'Failed to delete task');
        void refresh();
      }
    }
  };

  const deleteMeeting = async (meetingId: string) => {
    setSnapshot((prev) => ({
      ...prev,
      meetings: prev.meetings.filter((m) => m.id !== meetingId),
    }));
    if (backendOnline) {
      try {
        await api.deleteMeeting(meetingId);
      } catch (err) {
        reportError(err, 'Failed to delete meeting');
        void refresh();
      }
    }
  };

  const updateMember = async (
    memberId: string,
    patch: Partial<Pick<Member, 'status' | 'role' | 'defaultTier'>>
  ) => {
    setSnapshot((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m.id === memberId ? { ...m, ...patch } : m)),
    }));
    if (backendOnline) {
      try {
        const updated = await api.updateMember(memberId, patch);
        setSnapshot((prev) => ({
          ...prev,
          members: prev.members.map((m) => (m.id === memberId ? { ...m, ...updated } : m)),
        }));
      } catch (err) {
        reportError(err, 'Failed to update member');
        void refresh();
      }
    }
  };

  const deleteMember = async (memberId: string) => {
    setSnapshot((prev) => ({
      ...prev,
      members: prev.members.filter((m) => m.id !== memberId),
    }));
    if (backendOnline) {
      try {
        await api.deleteMember(memberId);
      } catch (err) {
        reportError(err, 'Failed to delete member');
        void refresh();
      }
    }
  };

  const updateFeatureStatus = async (featureId: string, status: string) => {
    if (!backendOnline) return;
    try {
      await api.updateFeatureStatus(featureId, status);
      await refresh();
    } catch (err) {
      reportError(err, 'Failed to update feature status');
    }
  };

  const createMember = async (
    payload: Pick<Member, 'name' | 'role' | 'kind' | 'accentColor' | 'defaultTier'>
  ) => {
    const initials = payload.name
      .split(' ')
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
    const temp: Member = {
      id: `mem-${Date.now()}`,
      name: payload.name,
      role: payload.role,
      kind: payload.kind,
      status: 'online',
      avatarInitials: initials || 'TM',
      accentColor: payload.accentColor || '#a3e635',
      defaultTier: payload.defaultTier,
      weeklyCapacityHours: 40,
      loggedHours: 0,
    };
    setSnapshot((prev) => ({ ...prev, members: [...prev.members, temp] }));
    if (backendOnline) {
      const created = await api.createMember(payload).catch(() => temp);
      setSnapshot((prev) => ({
        ...prev,
        members: prev.members.map((m) => (m.id === temp.id ? { ...temp, ...created } : m)),
      }));
    }
  };

  const logTrackedTime = (projectId: string, seconds: number, taskTitle?: string) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    const label = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
    const hoursAdded = Math.max(0.01, Number((seconds / 3600).toFixed(2)));
    const proj = snapshot.projects.find((p) => p.id === projectId);
    setSnapshot((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId ? { ...p, loggedHours: Number(((p.loggedHours ?? 0) + hoursAdded).toFixed(2)) } : p
      ),
    }));
    if (backendOnline) {
      const summary = taskTitle
        ? `Time Tracker: logged ${label} on "${taskTitle}"`
        : `Time Tracker: logged ${label}`;
      void addProjectUpdate(projectId, {
        authorId: snapshot.members[0]?.id ?? 'mem-lead',
        updateType: 'milestone',
        summary,
      }).catch((err) => reportError(err, 'Failed to persist tracked time'));
    }
    showUndo(`Logged ${label} to ${proj?.name ?? 'Studio'}`, () => {
      setSnapshot((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId
            ? { ...p, loggedHours: Math.max(0, Number(((p.loggedHours ?? 0) - hoursAdded).toFixed(2))) }
            : p
        ),
      }));
      setUndoToast(null);
    });
  };

  const setTrackerTaskId = (taskId: string) => {
    setTrackerMeta((prev) => ({ ...prev, taskId }));
  };

  const toggleTracker = () => {
    const now = Date.now();
    setTrackerNowMs(now);
    setTrackerMeta((prev) => {
      if (prev.running && prev.startedAtMs !== null) {
        const delta = Math.max(0, Math.floor((now - prev.startedAtMs) / 1000));
        return {
          ...prev,
          running: false,
          startedAtMs: null,
          accumulatedSec: prev.accumulatedSec + delta,
        };
      }
      return {
        ...prev,
        running: true,
        startedAtMs: now,
      };
    });
  };

  const stopAndLogTracker = () => {
    const task = snapshot.tasks.find((t) => t.id === trackerMeta.taskId) ?? snapshot.tasks[0];
    const targetProject =
      snapshot.projects.find((p) => p.id === task?.projectId) ?? snapshot.projects[0];
    if (trackerSeconds > 0 && targetProject) {
      logTrackedTime(targetProject.id, trackerSeconds, task?.title);
    }
    setTrackerMeta((prev) => ({
      ...prev,
      running: false,
      startedAtMs: null,
      accumulatedSec: 0,
    }));
  };

  const signIn = (email?: string, apiToken?: string) => {
    if (apiToken !== undefined) {
      setStoredApiToken(apiToken);
    }
    if (email) {
      setSnapshot((prev) => ({
        ...prev,
        settings: { ...prev.settings, email },
      }));
    }
    setIsSignedIn(true);
    try {
      localStorage.setItem('tandeo.signed_in', 'true');
    } catch {
      // ignore
    }
    void refresh();
  };

  const signOut = () => {
    setIsSignedIn(false);
    setStoredApiToken('');
    try {
      localStorage.setItem('tandeo.signed_in', 'false');
    } catch {
      // ignore
    }
  };

  const resetWorkspaceData = () => {
    if (backendOnline) {
      void api.resetWorkspace().then((data) => {
        setSnapshot(data);
        setChatMessages(data.chatMessages ?? []);
        setTeamBoards(data.teamBoards ?? []);
      });
    } else {
      setSnapshot(EMPTY_SNAPSHOT);
      setChatMessages([]);
      setTeamBoards([]);
    }
  };

  return (
    <WorkspaceContext.Provider
      value={{
        snapshot,
        loading,
        backendOnline,
        telemetryTotals,
        searchQuery,
        setSearchQuery,
        chatMessages,
        typingMember,
        teamBoards,
        undoToast,
        dismissUndo,
        errorToast,
        dismissError,
        isSignedIn,
        authRequired,
        signIn,
        signOut,
        refresh,
        syncWorkspace,
        createProject,
        updateProject,
        deleteProject,
        addProjectUpdate,
        createTask,
        moveTaskStatus,
        rescheduleTask,
        deleteTask,
        createMeeting,
        updateMeeting,
        provisionMeeting,
        deleteMeeting,
        toggleMeetingsEnabled,
        toggleMeetingActionItem,
        logTokenEvent,
        updateSettings,
        sendChatMessage,
        confirmChatIntent,
        clearChat,
        createTeamBoard,
        updateTeamBoard,
        deleteTeamBoard,
        createMember,
        updateMember,
        deleteMember,
        updateFeatureStatus,
        logTrackedTime,
        trackerRunning: trackerMeta.running,
        trackerSeconds,
        trackerTaskId: trackerMeta.taskId,
        setTrackerTaskId,
        toggleTracker,
        stopAndLogTracker,
        resetWorkspaceData,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}