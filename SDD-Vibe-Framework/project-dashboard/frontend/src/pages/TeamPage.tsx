import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pause,
  Play,
  Plus,
  Sparkles,
  Square,
  Users,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';

function formatStopwatch(sec: number): string {
  const h = String(Math.floor(sec / 3600)).padStart(2, '0');
  const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export const TeamPage: React.FC = () => {
  const { snapshot, teamBoards, createTeamBoard, createMember, logTrackedTime, rescheduleTask } = useWorkspace();
  const [tab, setTab] = useState<'overview' | 'members' | 'workload'>('overview');
  const [boardIndex, setBoardIndex] = useState(0);
  const [newBoardOpen, setNewBoardOpen] = useState(false);
  const [newBoardName, setNewBoardName] = useState('');
  const [chartPeriod, setChartPeriod] = useState<'this' | 'last'>('this');
  const [historyMemberId, setHistoryMemberId] = useState<string>(snapshot.members[0]?.id ?? '');
  const [historyMonthOffset, setHistoryMonthOffset] = useState(0);
  const [processStage, setProcessStage] = useState(1);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState('Product Engineer');
  const [inviteKind, setInviteKind] = useState<'human' | 'agent'>('human');
  const [insightPlaying, setInsightPlaying] = useState(false);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  const [trackerRunning, setTrackerRunning] = useState(false);
  const [trackerSeconds, setTrackerSeconds] = useState(0);
  const [trackerTaskId, setTrackerTaskId] = useState<string>(snapshot.tasks[0]?.id ?? '');

  useEffect(() => {
    if (!historyMemberId && snapshot.members[0]?.id) {
      setHistoryMemberId(snapshot.members[0].id);
    }
  }, [historyMemberId, snapshot.members]);

  useEffect(() => {
    if (!trackerTaskId && snapshot.tasks[0]?.id) {
      setTrackerTaskId(snapshot.tasks[0].id);
    }
  }, [trackerTaskId, snapshot.tasks]);

  useEffect(() => {
    if (!trackerRunning) return;
    const id = window.setInterval(() => setTrackerSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [trackerRunning]);

  const activeBoard = teamBoards[boardIndex % Math.max(1, teamBoards.length)] ?? {
    id: 'board-workspace',
    name: snapshot.projects[0]?.name ?? 'Core Team',
    subtitle: 'Workspace members',
    memberIds: snapshot.members.map((m) => m.id),
    accentStyle: 'peach',
  };

  const SCHEDULE_DAYS = useMemo(() => {
    const base = new Date();
    return Array.from({ length: 4 }, (_, i) => {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      const day = String(d.getDate()).padStart(2, '0');
      return { day, date: d.toISOString().slice(0, 10), label: day };
    });
  }, []);

  const chartData = useMemo(() => {
    const now = new Date();
    const yearOffset = chartPeriod === 'this' ? 0 : -1;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now.getFullYear() + yearOffset, now.getMonth() - (6 - i), 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const updCount = snapshot.updates.filter((u) => u.createdAt.startsWith(ym)).length;
      const tokCount = snapshot.tokenEvents.filter((e) => e.createdAt.startsWith(ym)).length;
      const val = Math.min(100, updCount * 12 + tokCount * 15);
      return { label: months[d.getMonth()], val, trend: val };
    });
  }, [chartPeriod, snapshot.updates, snapshot.tokenEvents]);

  const totalHours = useMemo(
    () => snapshot.tasks.reduce((s, t) => s + (t.estimatedHours ?? 0), 0),
    [snapshot.tasks]
  );

  const workedDays = useMemo(() => {
    const targetDate = new Date();
    targetDate.setMonth(targetDate.getMonth() + historyMonthOffset);
    const ym = `${targetDate.getFullYear()}-${String(targetDate.getMonth() + 1).padStart(2, '0')}`;
    const days = new Set<number>();
    snapshot.updates
      .filter((u) => (!historyMemberId || u.authorId === historyMemberId) && u.createdAt.startsWith(ym))
      .forEach((u) => days.add(new Date(u.createdAt).getDate()));
    snapshot.tokenEvents
      .filter((e) => (!historyMemberId || e.memberId === historyMemberId) && e.createdAt.startsWith(ym))
      .forEach((e) => days.add(new Date(e.createdAt).getDate()));
    return days;
  }, [historyMemberId, historyMonthOffset, snapshot.updates, snapshot.tokenEvents]);

  const trackedTask = snapshot.tasks.find((t) => t.id === trackerTaskId) ?? snapshot.tasks[0];
  const trackedProject = snapshot.projects.find((p) => p.id === trackedTask?.projectId);

  const handleCreateBoard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBoardName.trim()) return;
    void createTeamBoard({
      name: newBoardName.trim(),
      subtitle: 'Custom squad',
      memberIds: snapshot.members.slice(0, 4).map((m) => m.id),
      accentStyle: 'lime',
    });
    setNewBoardName('');
    setNewBoardOpen(false);
    setBoardIndex(teamBoards.length);
  };

  return (
    <div className="space-y-4">
      {/* Header Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-full glass-panel !rounded-full">
          {(['overview', 'members', 'workload'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold capitalize transition ${
                tab === t ? 'tandeo-pill-active' : 'text-[var(--text-secondary)]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setInviteOpen(true)}
          className="px-4 py-2 rounded-full glass-panel !rounded-full text-xs font-semibold flex items-center gap-1.5 text-[var(--text-primary)]"
        >
          <Plus className="w-3.5 h-3.5" />
          Invite
        </button>
      </div>

      {/* OVERVIEW TAB — Exact 8-col Left + 4-col Right Tandeo Bento */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* LEFT 8 COLUMNS */}
          <div className="xl:col-span-8 space-y-5">
            {/* Top 3 Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* 1. Tasks Hours */}
              <div className="glass-panel p-5 flex flex-col justify-between min-h-[184px]">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                    <span className="w-6 h-6 rounded-full tandeo-pill-active flex items-center justify-center">
                      <Clock className="w-3.5 h-3.5" />
                    </span>
                    Tasks
                  </span>
                  <Link to="/projects" className="w-7 h-7 rounded-full glass-panel-subtle flex items-center justify-center">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
                <div className="font-heading text-3xl font-bold my-2 text-[var(--text-primary)]">
                  {totalHours},4 h
                </div>
                <div className="space-y-2">
                  <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden flex">
                    <div className="h-full bg-[var(--accent)]" style={{ width: '42%' }} />
                    <div className="h-full bg-[var(--text-primary)]" style={{ width: '58%' }} />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span>● In work 43 h</span>
                    <span>● Completed 62 h</span>
                  </div>
                </div>
              </div>

              {/* 2. Flippable Team Board Card */}
              <div className="tandeo-warm-card p-5 flex flex-col justify-between min-h-[168px]">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full tandeo-pill-active flex items-center justify-center">
                      <Users className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-heading font-semibold text-sm">{activeBoard.name}</div>
                      <div className="text-[11px] opacity-75">{activeBoard.subtitle}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setBoardIndex((i) => (i - 1 + teamBoards.length) % Math.max(1, teamBoards.length))}
                      className="p-1 rounded-full hover:bg-black/10"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setBoardIndex((i) => (i + 1) % Math.max(1, teamBoards.length))}
                      className="p-1 rounded-full hover:bg-black/10"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="text-xs font-medium">{activeBoard.memberIds.length} Members</div>
                  <div className="flex items-center -space-x-2">
                    {activeBoard.memberIds.slice(0, 3).map((id) => {
                      const m = snapshot.members.find((x) => x.id === id);
                      return (
                        <div
                          key={id}
                          className="w-8 h-8 rounded-full border-2 border-white flex items-center justify-center text-[10px] font-bold text-zinc-900"
                          style={{ backgroundColor: m?.accentColor ?? '#a3e635' }}
                        >
                          {m?.avatarInitials ?? 'TM'}
                        </div>
                      );
                    })}
                    {activeBoard.memberIds.length > 3 && (
                      <div className="w-8 h-8 rounded-full border-2 border-white tandeo-pill-active flex items-center justify-center text-[10px] font-bold">
                        +{activeBoard.memberIds.length - 3}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* 3. Add New Board */}
              <div className="glass-panel p-4 flex flex-col items-center justify-center text-center min-h-[168px]">
                {newBoardOpen ? (
                  <form onSubmit={handleCreateBoard} className="w-full space-y-2.5">
                    <input
                      autoFocus
                      value={newBoardName}
                      onChange={(e) => setNewBoardName(e.target.value)}
                      placeholder="Board name..."
                      className="w-full px-3 py-2 rounded-xl glass-panel-subtle text-xs outline-none text-[var(--text-primary)]"
                    />
                    <div className="flex items-center gap-2">
                      <button type="submit" className="flex-1 py-1.5 rounded-full tandeo-pill-active text-xs font-semibold">
                        Create
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewBoardOpen(false)}
                        className="px-3 py-1.5 rounded-full glass-panel-subtle text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setNewBoardOpen(true)}
                    className="w-32 h-32 rounded-full border border-dashed border-[var(--text-muted)]/35 flex flex-col items-center justify-center gap-2 hover:border-[var(--accent-strong)] transition"
                  >
                    <span className="text-xs font-semibold text-[var(--text-primary)]">Add New Board</span>
                    <span className="w-7 h-7 rounded-full tandeo-warm-card flex items-center justify-center">
                      <Plus className="w-3.5 h-3.5" />
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Dark Productivity Chart */}
            <div className="tandeo-dark-card p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
              <div className="md:col-span-8 flex flex-col justify-between">
                <div className="relative h-48 flex items-end justify-between gap-3 pt-6 px-2">
                  <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 400 160" preserveAspectRatio="none">
                    <path
                      d={chartData
                        .map((d, i) => `${i === 0 ? 'M' : 'L'} ${28 + i * 57} ${140 - d.trend * 1.2}`)
                        .join(' ')}
                      fill="none"
                      stroke="var(--accent)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </svg>
                  {chartData.map((d, idx) => {
                    const isLast = idx === chartData.length - 1;
                    return (
                      <div key={d.label} className="flex-1 flex flex-col items-center gap-2 z-10">
                        <div className="w-full max-w-[38px] h-32 flex flex-col items-center justify-end gap-1.5">
                          {isLast && (
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: 'var(--accent)' }}
                            />
                          )}
                          <div
                            className={`w-full rounded-full transition-all duration-300 ${
                              isLast ? 'tandeo-hatched-bar' : 'bg-[#f4f3ef]'
                            }`}
                            style={{ height: `${d.val}%` }}
                          />
                        </div>
                        <span className="text-[10px] opacity-70">{d.label}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="flex items-center gap-4 text-[11px] opacity-80 pt-3">
                  <span>● This year</span>
                  <span style={{ color: 'var(--accent)' }}>● Last year</span>
                </div>
              </div>

              {/* Crisp White Right Sub-Panel */}
              <div className="md:col-span-4 rounded-2xl bg-white text-zinc-900 p-4 flex flex-col justify-between space-y-3">
                <div className="space-y-2.5">
                  <div className="p-2.5 rounded-xl bg-zinc-100 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-semibold">Productivity</div>
                      <div className="text-[10px] text-zinc-500">this week</div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-zinc-900 text-white text-[11px] font-bold">
                      -8%
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-zinc-100 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-semibold">Productivity</div>
                      <div className="text-[10px] text-zinc-500">this month</div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full tandeo-warm-card text-[11px] font-bold">
                      +13%
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-zinc-100">
                  <button
                    type="button"
                    onClick={() => setChartPeriod('this')}
                    className={`py-1.5 rounded-full text-[11px] font-semibold transition ${
                      chartPeriod === 'this' ? 'bg-zinc-900 text-white' : 'text-zinc-500'
                    }`}
                  >
                    This Year
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartPeriod('last')}
                    className={`py-1.5 rounded-full text-[11px] font-semibold transition ${
                      chartPeriod === 'last' ? 'bg-zinc-900 text-white' : 'text-zinc-500'
                    }`}
                  >
                    Last Year
                  </button>
                </div>
              </div>
            </div>

            {/* Schedule Card */}
            <div className="glass-panel p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-heading font-semibold text-base text-[var(--text-primary)]">
                  Schedule
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    {new Date().toLocaleDateString([], { month: 'long', year: 'numeric' })}
                  </span>
                  <div className="flex -space-x-1.5">
                    {snapshot.members.slice(0, 4).map((m) => (
                      <div
                        key={m.id}
                        className="w-6 h-6 rounded-full border border-white flex items-center justify-center text-[9px] font-bold text-zinc-900"
                        style={{ backgroundColor: m.accentColor }}
                      >
                        {m.avatarInitials}
                      </div>
                    ))}
                  </div>
                  <Link
                    to="/projects"
                    className="px-3 py-1 rounded-full glass-panel-subtle text-xs font-semibold flex items-center gap-1"
                  >
                    Add <span className="w-4 h-4 rounded-full tandeo-warm-card flex items-center justify-center text-[10px]">+</span>
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-4 space-y-3">
                  <div className="p-3.5 rounded-2xl glass-panel-subtle">
                    <div className="font-heading text-lg font-bold text-[var(--text-primary)]">
                      {snapshot.tasks.length} Upcoming
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">Tasks in two weeks</div>
                  </div>
                  <div className="p-3.5 rounded-2xl tandeo-warm-card space-y-2">
                    <div className="text-xs font-bold">Process · Card controls API</div>
                    {['Drafted', 'In review', 'Approved', 'Shipped'].map((stage, i) => (
                      <button
                        key={stage}
                        type="button"
                        onClick={() => setProcessStage(i)}
                        className={`w-full text-left px-3 py-1.5 rounded-full text-[11px] font-semibold transition ${
                          i === processStage ? 'tandeo-pill-active' : 'bg-white/45 hover:bg-white/70'
                        }`}
                      >
                        {stage}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Drag-and-Drop Day Columns with Circular Progress Rings */}
                <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {SCHEDULE_DAYS.map((col, colIdx) => {
                    const dayTasks = snapshot.tasks.filter((t) => t.dueDate === col.date);
                    return (
                      <div
                        key={col.date}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (draggedTaskId) {
                            void rescheduleTask(draggedTaskId, col.date, `to Nov ${col.label}`);
                            setDraggedTaskId(null);
                          }
                        }}
                        className="p-2.5 rounded-2xl glass-panel-subtle space-y-2 min-h-[210px]"
                      >
                        <div className="text-center text-xs font-bold text-[var(--text-primary)] pb-1 border-b border-[var(--glass-border)]">
                          {col.label}
                          {colIdx === 0 && <span className="block text-[9px] font-mono text-[var(--accent-strong)]">▼</span>}
                        </div>
                        {dayTasks.map((t, idx) => {
                          const assignee = snapshot.members.find((m) => m.id === t.assigneeId);
                          const pct = idx % 2 === 0 ? 80 : 45;
                          return (
                            <div
                              key={t.id}
                              draggable
                              onDragStart={() => setDraggedTaskId(t.id)}
                              className="p-2 rounded-2xl glass-panel cursor-grab active:cursor-grabbing flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                <div
                                  className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center text-[8px] font-bold text-zinc-900"
                                  style={{ backgroundColor: assignee?.accentColor ?? '#a3e635' }}
                                >
                                  {assignee?.avatarInitials ?? 'TM'}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-[10px] font-semibold text-[var(--text-primary)] truncate">
                                    {t.title}
                                  </div>
                                  <div className="text-[9px] font-mono text-[var(--text-muted)]">
                                    {t.estimatedHours ?? 8} hours
                                  </div>
                                </div>
                              </div>
                              <div className="w-7 h-7 rounded-full border-2 border-[var(--text-primary)]/70 flex items-center justify-center text-[8px] font-bold shrink-0">
                                {pct}%
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT 4 COLUMNS (Team Insights + History + Time Tracker) */}
          <div className="xl:col-span-4 space-y-5">
            {/* 1. Team Insights */}
            <div className="glass-panel p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-heading font-semibold text-sm text-[var(--text-primary)]">
                    Team Insights
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] truncate max-w-[210px]">
                    Pulse patient interviews: synthesis
                  </div>
                </div>
                <Link to="/meetings" className="text-[11px] font-medium text-[var(--text-secondary)] hover:underline">
                  View all
                </Link>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setInsightPlaying((p) => !p)}
                  className="w-9 h-9 rounded-full tandeo-pill-active flex items-center justify-center shrink-0"
                >
                  {insightPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
                </button>
                <div className="flex-1 flex items-center gap-0.5 h-6">
                  {[4, 8, 5, 10, 6, 12, 7, 9, 5, 11, 6, 8, 4, 7].map((h, i) => (
                    <span
                      key={i}
                      className={`flex-1 rounded-full ${
                        insightPlaying ? 'bg-[var(--accent-strong)] animate-pulse' : 'bg-[var(--text-muted)]/30'
                      }`}
                      style={{ height: `${h * 1.7}px` }}
                    />
                  ))}
                </div>
                <span className="text-[10px] font-mono text-[var(--text-muted)]">55:20</span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                <div className="flex -space-x-1.5">
                  {snapshot.members.slice(0, 3).map((m) => (
                    <div
                      key={m.id}
                      className="w-6 h-6 rounded-full border border-white dark:border-zinc-900 flex items-center justify-center text-[8px] font-bold text-zinc-900"
                      style={{ backgroundColor: m.accentColor }}
                    >
                      {m.avatarInitials}
                    </div>
                  ))}
                </div>
                <span>2 open action items</span>
              </div>
            </div>

            {/* 2. History Calendar */}
            <div className="tandeo-warm-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-heading font-semibold text-sm">History</div>
                  <div className="text-[11px] opacity-75">
                    Working days · {historyMemberId === 'mem-2' ? '118 h' : '84 h'}
                  </div>
                </div>
                <Link to="/calendar" className="w-7 h-7 rounded-full bg-white/50 flex items-center justify-center">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="flex items-center gap-1 overflow-x-auto pb-1">
                {snapshot.members.slice(0, 5).map((m, idx) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setHistoryMemberId(m.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 transition ${
                      historyMemberId === m.id ? 'tandeo-pill-active' : 'bg-white/35 hover:bg-white/60'
                    }`}
                  >
                    {idx === 0 ? 'Yours' : m.name.split(' ')[0]}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5 text-center text-[11px]">
                {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                  <span key={i} className="opacity-60 font-medium">{d}</span>
                ))}
                {(() => {
                  const now = new Date();
                  const histDate = new Date(now.getFullYear(), now.getMonth() + historyMonthOffset, 1);
                  const leadingEmpty = (histDate.getDay() + 6) % 7;
                  const daysInHist = new Date(histDate.getFullYear(), histDate.getMonth() + 1, 0).getDate();
                  return (
                    <>
                      {Array.from({ length: leadingEmpty }, (_, i) => (
                        <div key={`empty-${i}`} className="h-7 w-7" />
                      ))}
                      {Array.from({ length: daysInHist }, (_, i) => i + 1).map((day) => {
                        const worked = workedDays.has(day);
                        const isToday = historyMonthOffset === 0 && day === now.getDate();
                        return (
                          <div
                            key={day}
                            className={`h-7 w-7 mx-auto rounded-full flex items-center justify-center text-[11px] font-semibold transition ${
                              isToday
                                ? 'ring-2 ring-zinc-900 bg-white/70 text-zinc-900'
                                : worked
                                ? 'tandeo-pill-active'
                                : 'border border-dashed border-black/15 opacity-75'
                            }`}
                          >
                            {day}
                          </div>
                        );
                      })}
                    </>
                  );
                })()}
              </div>

              <div className="flex items-center justify-between text-xs font-medium pt-1">
                <button
                  type="button"
                  onClick={() => setHistoryMonthOffset((m) => Math.max(-6, m - 1))}
                  className="px-2 py-0.5 rounded-full hover:bg-black/10"
                >
                  ‹
                </button>
                <span>
                  {(() => {
                    const d = new Date();
                    d.setMonth(d.getMonth() + historyMonthOffset);
                    return d.toLocaleDateString([], { month: 'long', year: 'numeric' });
                  })()}
                </span>
                <button
                  type="button"
                  onClick={() => setHistoryMonthOffset((m) => Math.min(6, m + 1))}
                  className="px-2 py-0.5 rounded-full hover:bg-black/10"
                >
                  ›
                </button>
              </div>
            </div>

            {/* 3. Live Time Tracker */}
            <div className="tandeo-dark-card p-5 flex flex-col justify-between space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Clock className="w-4 h-4 text-[var(--accent)]" />
                  Time Tracker
                </div>
                <select
                  value={trackerTaskId}
                  onChange={(e) => setTrackerTaskId(e.target.value)}
                  className="px-3 py-1 rounded-full bg-white/10 text-xs outline-none max-w-[140px]"
                >
                  {snapshot.tasks.slice(0, 6).map((t) => (
                    <option key={t.id} value={t.id} className="text-zinc-900">
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="font-heading font-mono text-3xl font-bold tracking-tight">
                  {formatStopwatch(trackerSeconds)}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTrackerRunning((r) => !r)}
                    className="w-10 h-10 rounded-full lime-glow-btn flex items-center justify-center shadow-md"
                  >
                    {trackerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (trackerSeconds > 0 && trackedProject) {
                        logTrackedTime(trackedProject.id, trackerSeconds);
                      }
                      setTrackerRunning(false);
                      setTrackerSeconds(0);
                    }}
                    className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
                  >
                    <Square className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="text-xs opacity-80 flex items-center gap-2">
                <span
                  className={`w-2 h-2 rounded-full ${
                    trackerRunning ? 'bg-rose-400 animate-pulse' : 'bg-zinc-400'
                  }`}
                />
                <span>
                  {trackerRunning ? 'Recording time' : 'Paused'} · {trackedProject?.name ?? 'Studio'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MEMBERS TAB */}
      {tab === 'members' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {snapshot.members.map((m) => (
            <div key={m.id} className="glass-panel p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div
                  className="w-11 h-11 rounded-full flex items-center justify-center text-sm font-bold text-zinc-900"
                  style={{ backgroundColor: m.accentColor }}
                >
                  {m.avatarInitials}
                </div>
                <span className="px-2.5 py-0.5 rounded-full glass-panel-subtle text-[10px] font-semibold capitalize">
                  {m.status}
                </span>
              </div>
              <div>
                <div className="font-heading font-semibold text-base text-[var(--text-primary)] flex items-center gap-1.5">
                  {m.name}
                  {m.kind === 'agent' && <Sparkles className="w-3.5 h-3.5 text-[var(--accent-strong)]" />}
                </div>
                <div className="text-xs text-[var(--text-muted)]">{m.role}</div>
              </div>
              <div className="pt-2 border-t border-[var(--glass-border)] flex items-center justify-between text-xs">
                <span className="text-[var(--text-muted)]">Weekly logged</span>
                <span className="font-mono font-semibold text-[var(--text-primary)]">
                  {m.loggedHours ?? 32}h / {m.weeklyCapacityHours ?? 40}h
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* WORKLOAD TAB */}
      {tab === 'workload' && (
        <div className="glass-panel p-5 space-y-4">
          <h2 className="font-heading font-semibold text-base text-[var(--text-primary)]">
            Studio capacity &amp; workload
          </h2>
          <div className="space-y-4">
            {snapshot.members.map((m) => {
              const cap = m.weeklyCapacityHours ?? 40;
              const logged = m.loggedHours ?? 28;
              const pct = Math.min(100, Math.round((logged / cap) * 100));
              return (
                <div key={m.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--text-primary)]">{m.name}</span>
                    <span className="font-mono text-[var(--text-muted)]">
                      {logged}h / {cap}h ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: m.accentColor }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Invite Member / AI Agent Modal */}
      {inviteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={() => setInviteOpen(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!inviteName.trim()) return;
              await createMember({
                name: inviteName.trim(),
                role: inviteRole.trim() || 'Product Engineer',
                kind: inviteKind,
                accentColor: inviteKind === 'agent' ? '#c084fc' : '#a3e635',
                defaultTier: inviteKind === 'agent' ? 'standard' : undefined,
              });
              setInviteName('');
              setInviteOpen(false);
              setTab('members');
            }}
            className="glass-panel w-full max-w-md p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-heading text-lg font-bold text-[var(--text-primary)]">
              Invite to Studio Team
            </h3>
            <div className="space-y-3">
              <input
                required
                autoFocus
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                placeholder="Full name or AI agent name"
                className="w-full px-3.5 py-2.5 rounded-xl glass-panel-subtle text-sm outline-none"
              />
              <input
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value)}
                placeholder="Role (e.g. Design Engineer)"
                className="w-full px-3.5 py-2.5 rounded-xl glass-panel-subtle text-sm outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                {(['human', 'agent'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setInviteKind(k)}
                    className={`py-2 rounded-xl text-xs font-semibold capitalize ${
                      inviteKind === k ? 'tandeo-pill-active' : 'glass-panel-subtle'
                    }`}
                  >
                    {k === 'human' ? 'Human Teammate' : 'AI Agent'}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="px-4 py-2 rounded-full glass-panel-subtle text-xs font-semibold"
              >
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-full lime-glow-btn text-xs font-semibold">
                Add to Team
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};