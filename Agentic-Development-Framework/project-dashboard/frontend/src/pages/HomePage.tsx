import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Clock,
  GitBranch,
  RefreshCw,
  Sparkles,
  Users,
  Video,
  Zap,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { formatTokens, SpecBadge } from '../components/ui/Badges';

export const HomePage: React.FC = () => {
  const { snapshot, telemetryTotals, moveTaskStatus, syncWorkspace } = useWorkspace();
  const { projects, tasks, meetings, members, updates, workspaceContext } = snapshot;

  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const totalTasks = tasks.length || 1;
  const completionPct = Math.round((doneCount / totalTasks) * 100);
  const ringCircumference = 2 * Math.PI * 42;
  const ringOffset = ringCircumference * (1 - completionPct / 100);

  const nextMeeting = useMemo(
    () => meetings.find((m) => m.status === 'upcoming') ?? meetings[0],
    [meetings]
  );

  const onlineMembers = members.filter((m) => m.status !== 'offline');
  const todayTasks = tasks.filter((t) => t.status !== 'done').slice(0, 5);
  const totalHoursWeek = tasks.reduce((s, t) => s + (t.estimatedHours ?? 0), 0);

  return (
    <div className="space-y-5">
      {/* Live Agentic-Development Workspace Sync Banner */}
      {workspaceContext && (
        <div className="glass-panel px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-semibold">
              Live Sync · Agentic-Development v{workspaceContext.frameworkVersion}
            </span>
            {workspaceContext.projectTopic && (
              <span className="px-2.5 py-1 rounded-full bg-violet-500/15 text-violet-600 dark:text-violet-300 font-medium">
                {workspaceContext.projectTopic}
              </span>
            )}
            <span className="font-mono text-[var(--text-secondary)] truncate max-w-md" title={workspaceContext.workspaceRoot}>
              {workspaceContext.workspaceRoot}
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-[var(--text-primary)]">
              <GitBranch className="w-3.5 h-3.5" />
              {workspaceContext.gitBranch}
              {workspaceContext.gitDirtyCount > 0 && (
                <span className="text-amber-500">({workspaceContext.gitDirtyCount} modified)</span>
              )}
            </span>
            <span className="text-[var(--text-muted)]">
              {workspaceContext.features.length} specs · {workspaceContext.commands.length} commands
            </span>
          </div>
          <button
            type="button"
            onClick={() => void syncWorkspace()}
            className="px-3 py-1.5 rounded-full glass-panel-subtle text-xs font-semibold flex items-center gap-1.5 hover:border-[var(--glass-border-hover)]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sync Workspace
          </button>
        </div>
      )}

      {/* Top Row: Day at a glance + Progress Ring + Next Meeting + Week Figures */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Progress Ring Card */}
        <div className="glass-panel p-5 flex items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-[var(--text-muted)]">Day at a glance</div>
            <div className="font-heading text-3xl font-bold mt-1 text-[var(--text-primary)]">
              {completionPct}%
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-1">
              {doneCount} of {tasks.length} tasks shipped
            </div>
          </div>
          <svg className="w-24 h-24 -rotate-90 shrink-0" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r="42"
              fill="none"
              stroke="var(--glass-border)"
              strokeWidth="10"
            />
            <circle
              cx="50"
              cy="50"
              r="42"
              fill="none"
              stroke="var(--accent-strong)"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringOffset}
              className="transition-all duration-500"
            />
          </svg>
        </div>

        {/* Next Meeting Dark Card */}
        <div className="tandeo-dark-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/10 text-[var(--accent)]">
              NEXT UP
            </span>
            <Link to="/meetings" className="text-xs opacity-70 hover:opacity-100 flex items-center gap-1">
              All <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
          {nextMeeting ? (
            <div className="mt-3">
              <div className="font-heading font-semibold text-base truncate">{nextMeeting.title}</div>
              <div className="text-xs opacity-70 mt-0.5 flex items-center gap-2">
                <Video className="w-3.5 h-3.5" />
                <span>{nextMeeting.durationMin}m · {nextMeeting.locationLabel ?? 'Video call'}</span>
              </div>
            </div>
          ) : (
            <div className="text-xs opacity-70 mt-3">No upcoming meetings</div>
          )}
          <div className="mt-4 flex items-center justify-between">
            <div className="flex -space-x-2">
              {members.slice(0, 3).map((m) => (
                <div
                  key={m.id}
                  className="w-6 h-6 rounded-full border border-zinc-900 flex items-center justify-center text-[9px] font-bold text-zinc-900"
                  style={{ backgroundColor: m.accentColor }}
                >
                  {m.avatarInitials}
                </div>
              ))}
            </div>
            <Link
              to="/meetings"
              className="px-3 py-1 rounded-full lime-glow-btn text-[11px] font-semibold"
            >
              Join
            </Link>
          </div>
        </div>

        {/* Figures for the Week */}
        <div className="tandeo-warm-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold opacity-80">Figures for the week</span>
            <Clock className="w-4 h-4 opacity-70" />
          </div>
          <div className="my-2">
            <div className="font-heading text-3xl font-bold">{totalHoursWeek} h</div>
            <div className="text-xs opacity-75 mt-0.5">Scheduled across {projects.length} projects</div>
          </div>
          <div className="flex items-center justify-between text-xs font-medium pt-2 border-t border-black/10">
            <span>{tasks.filter((t) => t.status === 'in_progress').length} in progress</span>
            <span>{tasks.filter((t) => t.status === 'review').length} in review</span>
          </div>
        </div>

        {/* Dual-Budget Token Telemetry Pulse */}
        <div className="glass-panel p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-muted)] flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-[var(--accent-strong)]" />
              Dual-Budget Telemetry
            </span>
            <span className="text-xs font-mono font-semibold text-[var(--text-primary)]">
              ${telemetryTotals.totalCostUsd.toFixed(2)}
            </span>
          </div>
          <div className="my-2">
            <div className="font-heading text-2xl font-bold text-[var(--text-primary)]">
              {formatTokens(telemetryTotals.totalTokens)} tok
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-0.5">
              {telemetryTotals.budgetUsedPct}% of daily cap · {telemetryTotals.leanPct}% Lean-Burn
            </div>
          </div>
          <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${telemetryTotals.budgetUsedPct}%`, backgroundColor: 'var(--accent-strong)' }}
            />
          </div>
        </div>
      </div>

      {/* Main Grid: Project Progress + Today's Agenda + Who is Around */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Project Progress */}
        <div className="lg:col-span-5 glass-panel p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-heading font-semibold text-base text-[var(--text-primary)]">
                Project progress
              </h2>
              <p className="text-xs text-[var(--text-muted)]">Active studio & repository tracks</p>
            </div>
            <Link to="/projects" className="text-xs font-medium text-[var(--text-secondary)] hover:underline">
              View board →
            </Link>
          </div>
          <div className="space-y-3.5">
            {projects.slice(0, 5).map((p) => (
              <div key={p.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: p.color ?? 'var(--accent-strong)' }}
                    />
                    <span className="font-semibold text-[var(--text-primary)] truncate">{p.name}</span>
                    <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-mono text-[var(--text-muted)]">
                      <GitBranch className="w-2.5 h-2.5" />
                      {p.branch}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <SpecBadge status={p.specStatus} />
                    <span className="font-mono font-semibold text-[var(--text-primary)]">{p.progress}%</span>
                  </div>
                </div>
                <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${p.progress}%`, backgroundColor: p.color ?? 'var(--accent-strong)' }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Today's Agenda */}
        <div className="lg:col-span-4 glass-panel p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-heading font-semibold text-base text-[var(--text-primary)]">
                Today&apos;s agenda
              </h2>
              <p className="text-xs text-[var(--text-muted)]">Click a task to mark shipped</p>
            </div>
            <Link to="/projects" className="text-xs font-medium text-[var(--text-secondary)] hover:underline">
              All tasks →
            </Link>
          </div>
          <div className="space-y-2">
            {todayTasks.map((t) => {
              const proj = projects.find((p) => p.id === t.projectId);
              const assignee = members.find((m) => m.id === t.assigneeId);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => void moveTaskStatus(t.id, t.status === 'done' ? 'in_progress' : 'done')}
                  className="w-full flex items-center justify-between gap-3 p-2.5 rounded-xl glass-panel-subtle hover:border-[var(--glass-border-hover)] transition text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {t.status === 'done' ? (
                      <CheckCircle2 className="w-4 h-4 text-[var(--accent-strong)] shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--text-primary)] truncate">{t.title}</div>
                      <div className="text-[10px] text-[var(--text-muted)] truncate">
                        {proj?.name ?? 'Studio'} · {t.estimatedHours ?? 8}h
                      </div>
                    </div>
                  </div>
                  <div
                    className="w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-[9px] font-bold text-zinc-900"
                    style={{ backgroundColor: assignee?.accentColor ?? '#a3e635' }}
                  >
                    {assignee?.avatarInitials ?? 'TM'}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Who is Around + Recent Updates */}
        <div className="lg:col-span-3 space-y-4">
          <div className="glass-panel p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-heading font-semibold text-base text-[var(--text-primary)] flex items-center gap-2">
                <Users className="w-4 h-4" />
                Who is around
              </h2>
              <span className="text-xs font-mono text-[var(--text-muted)]">{onlineMembers.length} active</span>
            </div>
            <div className="space-y-2.5">
              {members.slice(0, 5).map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative">
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold text-zinc-900"
                        style={{ backgroundColor: m.accentColor }}
                      >
                        {m.avatarInitials}
                      </div>
                      <span
                        className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-zinc-900 ${
                          m.status === 'online'
                            ? 'bg-emerald-500'
                            : m.status === 'focus'
                            ? 'bg-amber-400'
                            : 'bg-zinc-400'
                        }`}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--text-primary)] truncate">{m.name}</div>
                      <div className="text-[10px] text-[var(--text-muted)] truncate">{m.role}</div>
                    </div>
                  </div>
                  {m.kind === 'agent' && (
                    <Sparkles className="w-3.5 h-3.5 text-[var(--accent-strong)] shrink-0" />
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel p-4 space-y-2">
            <div className="text-xs font-semibold text-[var(--text-primary)]">Latest studio updates</div>
            {updates.slice(0, 2).map((u) => (
              <div key={u.id} className="p-2.5 rounded-xl glass-panel-subtle text-[11px] space-y-0.5">
                <div className="font-medium text-[var(--text-primary)]">{u.summary}</div>
                <div className="text-[10px] text-[var(--text-muted)] font-mono">{u.commitRef ?? u.updateType}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};