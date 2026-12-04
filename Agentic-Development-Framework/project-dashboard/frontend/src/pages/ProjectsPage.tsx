import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Calendar,
  FileText,
  FolderPlus,
  Play,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { api } from '../services/api';
import { Priority, Project, ProjectStatus, SkillResolutionResult, TaskStatus, WorkspaceCheckResult } from '../types';
import { QuickActionModal } from '../components/modals/QuickActionModal';

const COLUMNS: Array<{ status: TaskStatus; label: string; dot: string }> = [
  { status: 'backlog', label: 'To do', dot: '#a1a1aa' },
  { status: 'in_progress', label: 'In progress', dot: '#38bdf8' },
  { status: 'review', label: 'In review', dot: '#f59e0b' },
  { status: 'done', label: 'Done', dot: '#84cc16' },
];

const PRIORITY_STYLE: Record<Priority, string> = {
  low: 'bg-zinc-500/15 text-[var(--text-secondary)]',
  medium: 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
  high: 'bg-rose-500/15 text-rose-600 dark:text-rose-300',
  critical: 'bg-rose-600/25 text-rose-700 dark:text-rose-200',
};

export const ProjectsPage: React.FC = () => {
  const {
    snapshot,
    moveTaskStatus,
    deleteTask,
    updateProject,
    deleteProject,
    updateFeatureStatus,
    refresh,
  } = useWorkspace();
  const [tab, setTab] = useState<'board' | 'tasks' | 'timeline' | 'sdd'>('board');
  const [docModal, setDocModal] = useState<{ path: string; content: string; updatedAt: string } | null>(null);
  const [docLoading, setDocLoading] = useState(false);

  const openDocViewer = async (filePath: string) => {
    setDocLoading(true);
    try {
      const res = await api.getWorkspaceDoc(filePath);
      setDocModal({ path: res.path, content: res.content, updatedAt: res.updatedAt });
    } catch {
      setDocModal({ path: filePath, content: 'Unable to load document.', updatedAt: '' });
    } finally {
      setDocLoading(false);
    }
  };
  const [checkResult, setCheckResult] = useState<WorkspaceCheckResult | null>(null);
  const [checking, setChecking] = useState(false);
  const [cmdFilter, setCmdFilter] = useState<'all' | 'workflow' | 'team'>('all');
  const [selectedDomain, setSelectedDomain] = useState<string>('saas');
  const [selectedCmd, setSelectedCmd] = useState<string | null>(null);
  const [resolvedSkills, setResolvedSkills] = useState<SkillResolutionResult | null>(null);
  const [resolvingSkills, setResolvingSkills] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const [agentPrompt, setAgentPrompt] = useState('');
  const [dispatching, setDispatching] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('all');
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [drawerProject, setDrawerProject] = useState<Project | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'project' | 'task'>('task');

  // Tasks list tab state
  const [taskSearch, setTaskSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'title' | 'dueDate' | 'hours'>('dueDate');

  const filteredTasks = useMemo(() => {
    const q = taskSearch.trim().toLowerCase();
    return snapshot.tasks
      .filter((t) => (selectedProjectId === 'all' ? true : t.projectId === selectedProjectId))
      .filter((t) => (statusFilter === 'all' ? true : t.status === statusFilter))
      .filter((t) => (!q ? true : t.title.toLowerCase().includes(q)))
      .sort((a, b) => {
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (sortBy === 'hours') return (b.estimatedHours ?? 8) - (a.estimatedHours ?? 8);
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [snapshot.tasks, selectedProjectId, statusFilter, taskSearch, sortBy]);

  const activeDrawerProject = drawerProject
    ? snapshot.projects.find((p) => p.id === drawerProject.id) ?? drawerProject
    : null;

  return (
    <div className="space-y-4">
      {/* Top Tabs + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-full glass-panel !rounded-full">
          <button
            type="button"
            onClick={() => setTab('board')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition flex items-center gap-1.5 ${
              tab === 'board' ? 'tandeo-pill-active' : 'text-[var(--text-secondary)]'
            }`}
          >
            Board <span className="opacity-70 font-mono">{filteredTasks.length}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('tasks')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
              tab === 'tasks' ? 'tandeo-pill-active' : 'text-[var(--text-secondary)]'
            }`}
          >
            Tasks
          </button>
          <button
            type="button"
            onClick={() => setTab('timeline')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
              tab === 'timeline' ? 'tandeo-pill-active' : 'text-[var(--text-secondary)]'
            }`}
          >
            Timeline
          </button>
          <button
            type="button"
            onClick={() => setTab('sdd')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition flex items-center gap-1.5 ${
              tab === 'sdd' ? 'tandeo-pill-active' : 'text-[var(--text-secondary)]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            ADLC Specs &amp; Gate
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => { setModalMode('project'); setModalOpen(true); }}
            className="px-3.5 py-2 rounded-full glass-panel !rounded-full text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5 hover:border-[var(--glass-border-hover)]"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            New project
          </button>
          <button
            type="button"
            onClick={() => { setModalMode('task'); setModalOpen(true); }}
            className="px-3.5 py-2 rounded-full tandeo-pill-active text-xs font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            New task
          </button>
        </div>
      </div>

      {/* Project Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedProjectId('all')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 transition ${
            selectedProjectId === 'all'
              ? 'tandeo-warm-card shadow-sm'
              : 'glass-panel-subtle text-[var(--text-secondary)]'
          }`}
        >
          All projects
        </button>
        {snapshot.projects.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setSelectedProjectId(p.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium shrink-0 flex items-center gap-1.5 transition ${
              selectedProjectId === p.id
                ? 'tandeo-warm-card font-semibold shadow-sm'
                : 'glass-panel-subtle text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color ?? 'var(--accent-strong)' }} />
            {p.name}
          </button>
        ))}
      </div>

      {/* BOARD TAB */}
      {tab === 'board' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.status);
            return (
              <div
                key={col.status}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (draggedTaskId) {
                    void moveTaskStatus(draggedTaskId, col.status);
                    setDraggedTaskId(null);
                  }
                }}
                className="glass-panel p-3.5 space-y-3 min-h-[420px]"
              >
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: col.dot }} />
                    <span className="text-xs font-semibold text-[var(--text-primary)]">{col.label}</span>
                    <span className="text-xs font-mono text-[var(--text-muted)]">{colTasks.length}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setModalMode('task'); setModalOpen(true); }}
                    className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-2.5">
                  {colTasks.map((t) => {
                    const proj = snapshot.projects.find((p) => p.id === t.projectId);
                    const member = snapshot.members.find((m) => m.id === t.assigneeId);
                    return (
                      <div
                        key={t.id}
                        draggable
                        onDragStart={() => setDraggedTaskId(t.id)}
                        className="p-3.5 rounded-2xl glass-panel-subtle glass-panel-hover cursor-grab active:cursor-grabbing space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 text-[10px] font-medium text-[var(--text-muted)]">
                            <span
                              className="w-1.5 h-1.5 rounded-full"
                              style={{ backgroundColor: proj?.color ?? 'var(--accent-strong)' }}
                            />
                            {proj?.name ?? 'Studio'}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize ${PRIORITY_STYLE[t.priority]}`}>
                            {t.priority === 'medium' ? 'Med' : t.priority}
                          </span>
                        </div>

                        <div className="text-sm font-semibold text-[var(--text-primary)] leading-snug">
                          {t.title}
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                            <Calendar className="w-3 h-3" />
                            <span>{t.dueDate}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-mono text-[var(--text-muted)]">
                              {t.estimatedHours ?? 8}h
                            </span>
                            <div
                              className="w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold text-zinc-900"
                              style={{ backgroundColor: member?.accentColor ?? '#a3e635' }}
                              title={member?.name}
                            >
                              {member?.avatarInitials ?? 'TM'}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TASKS TAB */}
      {tab === 'tasks' && (
        <div className="glass-panel p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={taskSearch}
                onChange={(e) => setTaskSearch(e.target.value)}
                placeholder="Search tasks..."
                className="w-full pl-9 pr-3 py-2 rounded-full glass-panel-subtle text-xs outline-none text-[var(--text-primary)]"
              />
            </div>
            <div className="flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-1.5 rounded-full glass-panel-subtle text-xs outline-none text-[var(--text-primary)]"
              >
                <option value="all">All stages</option>
                {COLUMNS.map((c) => (
                  <option key={c.status} value={c.status}>{c.label}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() =>
                  setSortBy((s) => (s === 'dueDate' ? 'hours' : s === 'hours' ? 'title' : 'dueDate'))
                }
                className="px-3 py-1.5 rounded-full glass-panel-subtle text-xs flex items-center gap-1.5 text-[var(--text-secondary)]"
              >
                <ArrowUpDown className="w-3 h-3" />
                Sort: {sortBy}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--glass-border)] text-[var(--text-muted)]">
                  <th className="py-2.5 px-3 font-medium">Task</th>
                  <th className="py-2.5 px-3 font-medium">Project</th>
                  <th className="py-2.5 px-3 font-medium">Stage</th>
                  <th className="py-2.5 px-3 font-medium">Priority</th>
                  <th className="py-2.5 px-3 font-medium">Assignee</th>
                  <th className="py-2.5 px-3 font-medium">Due</th>
                  <th className="py-2.5 px-3 font-medium text-right">Est.</th>
                  <th className="py-2.5 px-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--glass-border)]">
                {filteredTasks.map((t) => {
                  const proj = snapshot.projects.find((p) => p.id === t.projectId);
                  const member = snapshot.members.find((m) => m.id === t.assigneeId);
                  return (
                    <tr key={t.id} className="hover:bg-[var(--glass-bg-subtle)] transition">
                      <td className="py-3 px-3 font-semibold text-[var(--text-primary)]">{t.title}</td>
                      <td className="py-3 px-3 text-[var(--text-secondary)]">{proj?.name}</td>
                      <td className="py-3 px-3">
                        <select
                          value={t.status}
                          onChange={(e) => void moveTaskStatus(t.id, e.target.value as TaskStatus)}
                          className="px-2 py-1 rounded-lg glass-panel-subtle text-[11px] outline-none"
                        >
                          {COLUMNS.map((c) => (
                            <option key={c.status} value={c.status}>{c.label}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize ${PRIORITY_STYLE[t.priority]}`}>
                          {t.priority}
                        </span>
                      </td>
                      <td className="py-3 px-3">{member?.name}</td>
                      <td className="py-3 px-3 font-mono text-[var(--text-muted)]">{t.dueDate}</td>
                      <td className="py-3 px-3 text-right font-mono">{t.estimatedHours ?? 8}h</td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => void deleteTask(t.id)}
                          title="Delete task"
                          className="p-1.5 rounded-full glass-panel-subtle text-[var(--text-muted)] hover:text-rose-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TIMELINE TAB */}
      {tab === 'timeline' && (
        <div className="glass-panel p-5 space-y-4 overflow-x-auto">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-heading font-semibold text-base text-[var(--text-primary)]">
                Projects over time
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Kick-off to deadline, shaded to progress · Click a project to inspect
              </p>
            </div>
          </div>

          <div className="min-w-[720px] relative space-y-3 pt-2">
            {/* Month Header */}
            <div className="grid grid-cols-12 text-xs text-[var(--text-muted)] pb-2 border-b border-[var(--glass-border)]">
              <div className="col-span-3">Project</div>
              <div className="col-span-9 grid grid-cols-5 text-center font-medium">
                {[-2, -1, 0, 1, 2].map((offset) => {
                  const d = new Date();
                  d.setMonth(d.getMonth() + offset);
                  return <span key={offset}>{d.toLocaleDateString([], { month: 'long' })}</span>;
                })}
              </div>
            </div>

            {/* Today Vertical Marker */}
            <div className="relative space-y-3">
              <div
                className="absolute top-0 bottom-0 w-px bg-[var(--text-primary)]/40 z-10 pointer-events-none"
                style={{ left: '72%' }}
              >
                <span className="absolute -top-5 -translate-x-1/2 px-2 py-0.5 rounded-full tandeo-pill-active text-[10px] font-semibold">
                  Today
                </span>
              </div>

              {snapshot.projects.map((p, idx) => {
                const startPct = (idx % 3) * 14 + 4;
                const widthPct = Math.max(24, Math.min(62, p.progress * 0.65));
                return (
                  <div
                    key={p.id}
                    onClick={() => setDrawerProject(p)}
                    className="grid grid-cols-12 items-center py-2 px-2 rounded-xl hover:bg-[var(--glass-bg-subtle)] cursor-pointer transition"
                  >
                    <div className="col-span-3 pr-3">
                      <div className="text-sm font-semibold text-[var(--text-primary)]">{p.name}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {p.loggedHours ?? 120}h · due {p.deadline ?? '17 Dec'}
                      </div>
                    </div>
                    <div className="col-span-9 relative h-9 flex items-center">
                      <div
                        className="h-8 rounded-full flex items-center justify-between px-3 shadow-sm transition-all"
                        style={{
                          marginLeft: `${startPct}%`,
                          width: `${widthPct}%`,
                          backgroundColor: p.color ?? 'var(--accent)',
                          color: '#14180c',
                        }}
                      >
                        <span className="text-xs font-semibold truncate">{p.name}</span>
                        <div className="flex -space-x-1.5 shrink-0">
                          {snapshot.members.slice(0, 3).map((m) => (
                            <span
                              key={m.id}
                              className="w-5 h-5 rounded-full border border-white flex items-center justify-center text-[8px] font-bold bg-zinc-900 text-white"
                            >
                              {m.avatarInitials}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SDD SPECS & QUALITY GATE TAB */}
      {tab === 'sdd' && (
        <div className="space-y-4">
          <div className="glass-panel p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading font-semibold text-base text-[var(--text-primary)]">
                Agentic-Development Living Specs & Quality Gate
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Live data parsed from docs/spec.md, docs/agents/, docs/adlc.md, docs/decision-log.md, git status, and logs/
              </p>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {[
                  'Autonomy & Budgets',
                  'AGENT-### Contracts',
                  'Golden & Trajectory Evals',
                  'OWASP LLM Top-10',
                  '14-Team Ecosystem',
                  'FDE & Fine-Tuning',
                ].map((topic) => (
                  <span
                    key={topic}
                    className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-violet-500/10 text-violet-600 dark:text-violet-300 border border-violet-500/20"
                  >
                    {topic}
                  </span>
                ))}
              </div>
            </div>
            <button
              type="button"
              disabled={checking}
              onClick={async () => {
                setChecking(true);
                try {
                  const res = await api.runWorkspaceCheck();
                  setCheckResult(res);
                } finally {
                  setChecking(false);
                }
              }}
              className="px-4 py-2 rounded-full tandeo-pill-active text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5" />
              {checking ? 'Running checks...' : 'Run docs, manifest & AEO'}
            </button>
          </div>

          {checkResult && (
            <div className="glass-panel p-4 space-y-2 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <span className={`px-2.5 py-0.5 rounded-full font-semibold ${checkResult.docsOk ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' : 'bg-rose-500/15 text-rose-500'}`}>
                  check_docs.py: {checkResult.docsOk ? 'PASS' : 'FAIL'}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full font-semibold ${checkResult.manifestOk ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' : 'bg-rose-500/15 text-rose-500'}`}>
                  manifest.py --check: {checkResult.manifestOk ? 'PASS' : 'FAIL'}
                </span>
                {checkResult.aeoOk !== undefined && (
                  <span className={`px-2.5 py-0.5 rounded-full font-semibold ${checkResult.aeoOk ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' : 'bg-rose-500/15 text-rose-500'}`}>
                    check_aeo.py: {checkResult.aeoOk ? 'PASS' : 'FAIL'}
                  </span>
                )}
                {checkResult.aiSecurityOk !== undefined && (
                  <span className={`px-2.5 py-0.5 rounded-full font-semibold ${checkResult.aiSecurityOk ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' : 'bg-rose-500/15 text-rose-500'}`}>
                    ai_security_check.py: {checkResult.aiSecurityOk ? 'PASS' : 'FAIL'}
                  </span>
                )}
              </div>
              <pre className="p-3 rounded-xl bg-black/20 text-[11px] font-mono overflow-x-auto whitespace-pre-wrap">
                {checkResult.docsOutput}{'\n'}{checkResult.manifestOutput}{checkResult.aeoOutput ? `\n${checkResult.aeoOutput}` : ''}{checkResult.aiSecurityOutput ? `\n${checkResult.aiSecurityOutput}` : ''}
              </pre>
            </div>
          )}

          {/* Agent Development Queue (Dashboard -> Agent) */}
          <div className="glass-panel p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-heading font-semibold text-[var(--text-primary)]">
                  Agent Development Queue ({snapshot.workspaceContext?.inbox?.length ?? 0})
                </div>
                <div className="text-xs text-[var(--text-muted)]">
                  Updates here write to docs/dashboard-inbox.md so AI agents develop them automatically
                </div>
              </div>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!agentPrompt.trim() || dispatching) return;
                setDispatching(true);
                try {
                  await api.dispatchToAgent({
                    kind: 'feature',
                    target: snapshot.projects[0]?.name ?? 'workspace',
                    instruction: agentPrompt.trim(),
                  });
                  setAgentPrompt('');
                  await refresh();
                } finally {
                  setDispatching(false);
                }
              }}
              className="flex flex-wrap items-center gap-2"
            >
              <input
                value={agentPrompt}
                onChange={(e) => setAgentPrompt(e.target.value)}
                placeholder="Describe a feature, fix, or update for the agent to develop..."
                className="flex-1 min-w-[220px] px-3.5 py-2 rounded-full glass-panel-subtle text-xs outline-none text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
              <button
                type="submit"
                disabled={dispatching || !agentPrompt.trim()}
                className="px-4 py-2 rounded-full tandeo-pill-active text-xs font-semibold disabled:opacity-50"
              >
                {dispatching ? 'Queueing...' : 'Send to Agent'}
              </button>
            </form>
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {(snapshot.workspaceContext?.inbox ?? []).map((item) => (
                <div key={item.id} className="p-3 rounded-xl glass-panel-subtle flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-[var(--text-primary)]">
                      {item.id} · {item.instruction}
                    </div>
                    <div className="text-[10px] font-mono text-[var(--text-muted)]">
                      {item.kind} · {item.target} · {new Date(item.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {(['PENDING', 'IN_PROGRESS', 'DONE'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={async () => {
                          await api.updateInboxStatus(item.id, st);
                          await refresh();
                        }}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono transition ${
                          item.status === st
                            ? 'tandeo-pill-active font-bold'
                            : 'bg-black/10 dark:bg-white/10 text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              {(snapshot.workspaceContext?.inbox?.length ?? 0) === 0 && (
                <div className="text-xs text-[var(--text-muted)]">No queued agent requests yet.</div>
              )}
            </div>
          </div>

          {/* Slash Commands & Deterministic Skill Resolver */}
          <div className="glass-panel p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-heading font-semibold text-[var(--text-primary)]">
                  Slash Commands &amp; Skill Resolver ({snapshot.workspaceContext?.commands.length ?? 0})
                </div>
                <div className="text-xs text-[var(--text-muted)]">
                  Click any command to copy it and inspect its active gate skills, 1:1 team, and Rank #1 Git reference
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Universal Domain Track"
                  value={selectedDomain}
                  onChange={(e) => setSelectedDomain(e.target.value)}
                  className="px-2.5 py-1 rounded-full glass-panel-subtle text-[11px] font-medium outline-none"
                >
                  <option value="saas">SaaS / Web</option>
                  <option value="ecommerce">E-commerce / Brand</option>
                  <option value="app">Software / App</option>
                  <option value="agents">Agents Creations</option>
                  <option value="llm">LLMs / Fine-Tuning / Features</option>
                  <option value="aiml">AI / ML Development</option>
                  <option value="genai">Generative AI</option>
                  <option value="automation">AI Automations</option>
                  <option value="ml">ML / DL / DS</option>
                  <option value="cv">Computer Vision</option>
                  <option value="os">OS / Systems</option>
                </select>
                <div className="inline-flex items-center gap-1 p-1 rounded-full glass-panel-subtle text-[11px]">
                {(['all', 'workflow', 'team'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setCmdFilter(f)}
                    className={`px-2.5 py-1 rounded-full font-semibold capitalize transition ${
                      cmdFilter === f ? 'tandeo-pill-active' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {f}
                  </button>
                ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
              {(snapshot.workspaceContext?.commands ?? [])
                .filter((c) => (cmdFilter === 'all' ? true : (c.category ?? 'workflow') === cmdFilter))
                .map((cmd) => (
                  <button
                    key={cmd.command}
                    type="button"
                    title={cmd.description}
                    onClick={async () => {
                      navigator.clipboard?.writeText(cmd.command).catch(() => {});
                      setCopiedCmd(cmd.command);
                      setTimeout(() => setCopiedCmd((prev) => (prev === cmd.command ? null : prev)), 1500);
                      setSelectedCmd(cmd.command);
                      setResolvingSkills(true);
                      try {
                        const res = await api.resolveSkills({ command: cmd.command, track: 'ADLC', domain: selectedDomain });
                        setResolvedSkills(res);
                      } catch {
                        setResolvedSkills(null);
                      } finally {
                        setResolvingSkills(false);
                      }
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-mono transition border ${
                      selectedCmd === cmd.command
                        ? 'tandeo-pill-active border-transparent font-semibold'
                        : 'glass-panel-subtle border-[var(--glass-border)] text-[var(--text-primary)] hover:border-[var(--glass-border-hover)]'
                    }`}
                  >
                    {copiedCmd === cmd.command ? `${cmd.command} (copied)` : cmd.command}
                  </button>
                ))}
            </div>

            {selectedCmd && (
              <div className="p-3 rounded-xl glass-panel-subtle text-xs space-y-2">
                {resolvingSkills ? (
                  <div className="text-[var(--text-muted)]">Resolving active skills for {selectedCmd}...</div>
                ) : resolvedSkills ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-[var(--text-primary)]">
                        {selectedCmd} · Track {resolvedSkills.context?.track ?? 'ADLC'}
                      </span>
                      {resolvedSkills.team_context && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-semibold text-[11px]">
                          {resolvedSkills.team_context.teams?.join(', ') ?? resolvedSkills.team_context.team_id}
                          {resolvedSkills.team_context.step ? ` (${resolvedSkills.team_context.step})` : ''}
                          {resolvedSkills.team_context.name ? `: ${resolvedSkills.team_context.name}` : ''}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(resolvedSkills.active ?? []).map((sk) => (
                        <span
                          key={sk.name}
                          className="px-2 py-0.5 rounded-md bg-black/10 dark:bg-white/10 font-mono text-[10px] text-[var(--text-primary)]"
                          title={sk.why_now ?? sk.matched_by ?? sk.mode}
                        >
                          {sk.name} ({sk.mode})
                        </span>
                      ))}
                    </div>
                    {resolvedSkills.best_git_refs && resolvedSkills.best_git_refs.length > 0 && (
                      <div className="text-[11px] text-[var(--text-muted)]">
                        Rank #1 Git Ref:{' '}
                        <a
                          href={resolvedSkills.best_git_refs[0].url}
                          target="_blank"
                          rel="noreferrer"
                          className="underline text-[var(--text-primary)] font-mono"
                        >
                          {resolvedSkills.best_git_refs[0].repo}
                        </a>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-[var(--text-muted)]">Skill resolver unavailable for {selectedCmd}.</div>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="glass-panel p-5 space-y-3">
              <div className="text-sm font-heading font-semibold text-[var(--text-primary)]">
                Feature Specs ({snapshot.workspaceContext?.features.length ?? 0})
              </div>
              <div className="space-y-2">
                {(snapshot.workspaceContext?.features ?? []).map((f) => (
                  <div key={f.id} className="p-3 rounded-xl glass-panel-subtle flex items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => void openDocViewer(f.filePath)}
                      className="min-w-0 text-left hover:underline"
                    >
                      <div className="font-semibold text-[var(--text-primary)] truncate flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 shrink-0 text-[var(--accent-strong)]" />
                        {f.id} · {f.title}
                      </div>
                      <div className="text-[10px] font-mono text-[var(--text-muted)] truncate">{f.filePath} · v{f.version}</div>
                    </button>
                    <select
                      value={f.status.toUpperCase()}
                      onChange={(e) => void updateFeatureStatus(f.id, e.target.value)}
                      className="px-2 py-1 rounded-full bg-black/10 dark:bg-white/10 font-mono text-[10px] shrink-0 outline-none text-[var(--text-primary)]"
                    >
                      <option value="PROTOTYPE">PROTOTYPE</option>
                      <option value="DRAFT">DRAFT</option>
                      <option value="IN REVIEW">IN REVIEW</option>
                      <option value="APPROVED">APPROVED</option>
                    </select>
                  </div>
                ))}
                {(snapshot.workspaceContext?.features.length ?? 0) === 0 && (
                  <div className="text-xs text-[var(--text-muted)]">No features indexed in docs/spec.md yet.</div>
                )}
              </div>
            </div>

            <div className="glass-panel p-5 space-y-3">
              <div className="text-sm font-heading font-semibold text-[var(--text-primary)]">
                Git Working Tree ({snapshot.workspaceContext?.gitDirtyCount ?? 0} modified)
              </div>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {(snapshot.workspaceContext?.gitDirtyFiles ?? []).map((line) => (
                  <div key={line} className="text-[11px] font-mono text-[var(--text-secondary)]">
                    {line}
                  </div>
                ))}
                {(snapshot.workspaceContext?.gitDirtyFiles?.length ?? 0) === 0 && (
                  <div className="text-xs text-[var(--text-muted)]">Working tree clean.</div>
                )}
              </div>

              <div className="pt-2 border-t border-[var(--glass-border)] text-sm font-heading font-semibold text-[var(--text-primary)]">
                Logs ({snapshot.workspaceContext?.logs.length ?? 0})
              </div>
              <div className="space-y-2 max-h-44 overflow-y-auto">
                {(snapshot.workspaceContext?.logs ?? []).map((l) => (
                  <button
                    key={l.file}
                    type="button"
                    onClick={() => void openDocViewer(l.file)}
                    className="w-full text-left p-2.5 rounded-xl glass-panel-subtle text-[11px] hover:border-[var(--glass-border-hover)] transition"
                  >
                    <div className="flex justify-between font-mono font-semibold text-[var(--text-primary)]">
                      <span>{l.file}</span>
                      <span>{l.lines} lines</span>
                    </div>
                    {l.tailLines && l.tailLines.length > 0 && (
                      <div className="mt-1 text-[10px] font-mono text-[var(--text-muted)] truncate">
                        {l.tailLines[l.tailLines.length - 1]}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Governance: ADRs, Change Requests, Approvals & Error/Risk Trackers */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="glass-panel p-5 space-y-2.5">
              <div className="text-sm font-heading font-semibold text-[var(--text-primary)]">
                ADRs ({snapshot.workspaceContext?.adrs?.length ?? 0})
              </div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {(snapshot.workspaceContext?.adrs ?? []).map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => void openDocViewer(a.filePath)}
                    className="w-full text-left p-2.5 rounded-xl glass-panel-subtle text-xs hover:border-[var(--glass-border-hover)]"
                  >
                    <div className="font-semibold text-[var(--text-primary)] truncate">{a.title}</div>
                    <div className="text-[10px] font-mono text-[var(--text-muted)]">{a.id} · {a.status}</div>
                  </button>
                ))}
                {(snapshot.workspaceContext?.adrs?.length ?? 0) === 0 && (
                  <div className="text-xs text-[var(--text-muted)]">No ADRs found in docs/adrs/.</div>
                )}
              </div>
            </div>

            <div className="glass-panel p-5 space-y-2.5">
              <div className="text-sm font-heading font-semibold text-[var(--text-primary)]">
                Approvals &amp; Changes ({(snapshot.workspaceContext?.approvals?.length ?? 0) + (snapshot.workspaceContext?.changeRequests?.length ?? 0)})
              </div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {[...(snapshot.workspaceContext?.approvals ?? []), ...(snapshot.workspaceContext?.changeRequests ?? [])].map((doc) => (
                  <button
                    key={doc.filePath}
                    type="button"
                    onClick={() => void openDocViewer(doc.filePath)}
                    className="w-full text-left p-2.5 rounded-xl glass-panel-subtle text-xs hover:border-[var(--glass-border-hover)]"
                  >
                    <div className="font-semibold text-[var(--text-primary)] truncate">{doc.title}</div>
                    <div className="text-[10px] font-mono text-[var(--text-muted)]">{doc.id} · {doc.status}</div>
                  </button>
                ))}
                {(snapshot.workspaceContext?.approvals?.length ?? 0) + (snapshot.workspaceContext?.changeRequests?.length ?? 0) === 0 && (
                  <div className="text-xs text-[var(--text-muted)]">No approvals or change requests yet.</div>
                )}
              </div>
            </div>

            <div className="glass-panel p-5 space-y-2.5">
              <div className="text-sm font-heading font-semibold text-[var(--text-primary)]">
                Error &amp; Risk Trackers
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => void openDocViewer('docs/error-tracker.md')}
                  className="p-3 rounded-xl glass-panel-subtle text-left hover:border-[var(--glass-border-hover)]"
                >
                  <div className="font-heading text-lg font-bold text-[var(--text-primary)]">
                    {snapshot.workspaceContext?.trackers?.errorsOpen ?? 0}
                  </div>
                  <div className="text-[10px] text-[var(--text-muted)]">Open errors</div>
                </button>
                <button
                  type="button"
                  onClick={() => void openDocViewer('docs/risk-register.md')}
                  className="p-3 rounded-xl glass-panel-subtle text-left hover:border-[var(--glass-border-hover)]"
                >
                  <div className="font-heading text-lg font-bold text-[var(--text-primary)]">
                    {snapshot.workspaceContext?.trackers?.risksOpen ?? 0}
                  </div>
                  <div className="text-[10px] text-[var(--text-muted)]">Open risks</div>
                </button>
              </div>
              <button
                type="button"
                onClick={() => void openDocViewer('docs/release-checklist.md')}
                className="w-full py-1.5 rounded-full glass-panel-subtle text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                View Release Checklist
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Project Detail Slide-Over Drawer */}
      {activeDrawerProject && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs"
          onClick={() => setDrawerProject(null)}
        >
          <div
            className="w-full max-w-md h-full glass-panel !rounded-l-3xl !rounded-r-none p-6 overflow-y-auto flex flex-col justify-between space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-heading text-2xl font-bold text-[var(--text-primary)]">
                    {activeDrawerProject.name}
                  </h2>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    {activeDrawerProject.client ?? activeDrawerProject.branch}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerProject(null)}
                  className="p-1.5 rounded-full glass-panel-subtle text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-start gap-2.5 text-sm text-[var(--text-secondary)]">
                <span
                  className="w-3 h-3 rounded-full mt-1 shrink-0"
                  style={{ backgroundColor: activeDrawerProject.color ?? 'var(--accent-strong)' }}
                />
                <p>{activeDrawerProject.description}</p>
              </div>

              {/* Status Switcher */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[var(--text-muted)]">Status</div>
                <div className="inline-flex items-center gap-1.5">
                  {(['active', 'paused', 'completed'] as ProjectStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => void updateProject(activeDrawerProject.id, { status: st })}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition ${
                        activeDrawerProject.status === st
                          ? 'tandeo-pill-active'
                          : 'glass-panel-subtle text-[var(--text-secondary)]'
                      }`}
                    >
                      {st === 'completed' ? 'Done' : st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Hours Budget */}
              {(() => {
                const projTasks = snapshot.tasks.filter((t) => t.projectId === activeDrawerProject.id);
                const estTotal = projTasks.reduce((s, t) => s + (t.estimatedHours ?? 8), 0);
                const loggedH = activeDrawerProject.loggedHours ?? 0;
                const budgetH = activeDrawerProject.budgetHours ?? Math.max(8, estTotal);
                const pct = Math.min(100, Math.round((loggedH / Math.max(1, budgetH)) * 100));
                return (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--text-muted)]">Hours</span>
                      <span className="font-mono font-semibold text-[var(--text-primary)]">
                        {loggedH} h of {budgetH} h budget
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: activeDrawerProject.color ?? 'var(--accent-strong)',
                        }}
                      />
                    </div>
                  </div>
                );
              })()}

              {/* Deadline & People */}
              <div className="space-y-1.5">
                <div className="text-xs text-[var(--text-muted)]">Deadline</div>
                <div className="text-sm font-semibold text-[var(--text-primary)]">
                  {activeDrawerProject.startDate ?? '—'} — {activeDrawerProject.deadline ?? '—'}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs text-[var(--text-muted)]">People</div>
                <div className="flex items-center gap-1.5">
                  {snapshot.members.slice(0, 6).map((m) => (
                    <div
                      key={m.id}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold text-zinc-900"
                      style={{ backgroundColor: m.accentColor }}
                      title={m.name}
                    >
                      {m.avatarInitials}
                    </div>
                  ))}
                </div>
              </div>

              {/* Tasks by Stage */}
              <div className="space-y-2">
                <div className="text-xs text-[var(--text-muted)]">Tasks by stage</div>
                <div className="grid grid-cols-4 gap-2">
                  {COLUMNS.map((c) => {
                    const count = snapshot.tasks.filter(
                      (t) => t.projectId === activeDrawerProject.id && t.status === c.status
                    ).length;
                    return (
                      <div key={c.status} className="p-3 rounded-xl glass-panel-subtle text-center">
                        <div className="font-heading text-lg font-bold text-[var(--text-primary)]">{count}</div>
                        <div className="text-[10px] text-[var(--text-muted)]">{c.label}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  setModalMode('task');
                  setDrawerProject(null);
                  setModalOpen(true);
                }}
                className="w-full py-3 rounded-full tandeo-pill-active text-xs font-semibold flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Add a task to {activeDrawerProject.name}
              </button>
              {activeDrawerProject.id !== 'proj-workspace' && (
                <button
                  type="button"
                  onClick={() => {
                    void deleteProject(activeDrawerProject.id);
                    setDrawerProject(null);
                  }}
                  className="w-full py-2.5 rounded-full glass-panel-subtle text-xs font-semibold text-rose-500 flex items-center justify-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Project
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Workspace Document & Log Viewer Modal */}
      {(docModal || docLoading) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={() => setDocModal(null)}
        >
          <div
            className="glass-panel w-full max-w-3xl max-h-[85vh] p-6 flex flex-col gap-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-mono text-sm font-bold text-[var(--text-primary)]">
                  {docLoading ? 'Loading document...' : docModal?.path}
                </div>
                {docModal?.updatedAt && (
                  <div className="text-[10px] text-[var(--text-muted)]">
                    Updated {new Date(docModal.updatedAt).toLocaleString()}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setDocModal(null)}
                className="p-1.5 rounded-full glass-panel-subtle text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <pre className="flex-1 overflow-auto p-4 rounded-2xl bg-black/15 dark:bg-black/35 text-[11px] font-mono whitespace-pre-wrap text-[var(--text-primary)]">
              {docLoading ? 'Fetching file contents...' : docModal?.content}
            </pre>
          </div>
        </div>
      )}

      <QuickActionModal
        open={modalOpen}
        initialMode={modalMode}
        defaultProjectId={activeDrawerProject?.id}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
};