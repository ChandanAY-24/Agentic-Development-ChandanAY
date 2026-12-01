import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  CalendarDays,
  Clock,
  Cloud,
  FolderKanban,
  Home,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Pause,
  Play,
  Search,
  Send,
  Settings,
  Sun,
  Undo2,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useAppearance } from '../../context/AppearanceContext';
import { QuickActionModal } from '../modals/QuickActionModal';
import { CommandFinderModal } from '../modals/CommandFinderModal';

const NAV_ITEMS = [
  { to: '/home', label: 'Home', icon: Home },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/meetings', label: 'Meetings', icon: Video },
  { to: '/team', label: 'Team', icon: Users },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const ROUTE_TITLES: Record<string, { title: string; subtitle: string }> = {
  '/home': { title: 'Home', subtitle: 'Your studio day at a glance & telemetry pulse' },
  '/projects': { title: 'Your Projects', subtitle: 'Every client project, its tasks and where they stand' },
  '/meetings': { title: 'Your Meetings', subtitle: 'Calls, crits and the notes they leave behind' },
  '/team': { title: 'Your Team', subtitle: 'Manage the people behind every project' },
  '/analytics': { title: 'Team Analytics', subtitle: 'How the studio spends its hours & token budgets' },
  '/calendar': { title: 'Your Calendar', subtitle: 'Meetings, deadlines and days off in one place' },
  '/settings': { title: 'Settings', subtitle: 'Appearance, profile, DB adapter & token budgets' },
};

function formatCountdown(seconds: number): string {
  const abs = Math.max(0, Math.floor(seconds));
  const h = String(Math.floor(abs / 3600)).padStart(2, '0');
  const m = String(Math.floor((abs % 3600) / 60)).padStart(2, '0');
  const s = String(abs % 60).padStart(2, '0');
  return `-${h}:${m}:${s}`;
}

export const AppShell: React.FC = () => {
  const { pathname } = useLocation();
  const {
    snapshot,
    chatMessages,
    typingMember,
    sendChatMessage,
    clearChat,
    undoToast,
    dismissUndo,
    errorToast,
    dismissError,
    signOut,
  } = useWorkspace();
  const { appearance, toggleTheme } = useAppearance();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [finderOpen, setFinderOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages.length]);

  const selfMemberId = useMemo(
    () => snapshot.members.find((m) => m.kind === 'human')?.id ?? snapshot.members[0]?.id ?? 'mem-lead',
    [snapshot.members]
  );
  const [now, setNow] = useState(() => new Date());
  const [countdownSec, setCountdownSec] = useState(4497); // 01:14:57 live tick

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
      setCountdownSec((prev) => (prev > 0 ? prev - 1 : 4497));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setFinderOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setFinderOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const meta = ROUTE_TITLES[pathname] ?? ROUTE_TITLES['/home'];
  const codebaseName = useMemo(() => {
    const parts = (snapshot.settings.workspaceRoot || '').replace(/\\/g, '/').split('/').filter(Boolean);
    return parts[parts.length - 1] || 'SDD-Vibe-Framework';
  }, [snapshot.settings.workspaceRoot]);

  const codebaseInitials = useMemo(() => {
    const words = codebaseName.split(/[-_\s]+/).filter(Boolean);
    if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
    return codebaseName.slice(0, 2).toUpperCase();
  }, [codebaseName]);

  useEffect(() => {
    document.title = `${codebaseName} — Workspace & Token Telemetry`;
  }, [codebaseName]);
  const onlineCount = useMemo(
    () => snapshot.members.filter((m) => m.status !== 'offline').length,
    [snapshot.members]
  );
  const nextMeeting = useMemo(
    () => snapshot.meetings.find((m) => m.status === 'upcoming') ?? snapshot.meetings[0],
    [snapshot.meetings]
  );

  const handleChatSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    void sendChatMessage(chatInput);
    setChatInput('');
  };

  const formattedTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const formattedDate = now.toLocaleDateString([], { day: 'numeric', month: 'short', weekday: 'short' });

  return (
    <div className="min-h-screen flex text-[var(--text-primary)]">
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Left Frosted Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 lg:top-4 left-0 z-40 h-screen lg:h-[calc(100vh-2rem)] lg:ml-4 w-[264px] shrink-0 p-4 flex flex-col justify-between glass-panel !rounded-3xl transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="space-y-4 overflow-y-auto pr-0.5">
          {/* Dynamic Codebase Brand */}
          <div className="flex items-center justify-between px-2 pt-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl tandeo-pill-active flex items-center justify-center font-extrabold text-xs shrink-0 shadow-sm">
                {codebaseInitials}
              </div>
              <span
                className="font-heading font-bold text-sm tracking-tight text-[var(--text-primary)] truncate"
                title={codebaseName}
              >
                {codebaseName}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Nav Links */}
          <nav className="space-y-1">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-full text-sm font-medium transition ${
                    isActive
                      ? 'tandeo-pill-active shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--glass-bg-subtle)]'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          {/* Embedded Studio Chat Widget */}
          <div className="glass-panel-subtle rounded-2xl p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                  <MessageSquare className="w-3.5 h-3.5" />
                  Project Chat
                </div>
                <div className="text-[10px] text-[var(--text-muted)]">{onlineCount} active · /help for commands</div>
              </div>
              <div className="flex items-center gap-1">
                {chatMessages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void clearChat()}
                    className="text-[10px] text-[var(--text-muted)] hover:text-[var(--text-primary)] px-1.5 py-0.5"
                    title="Clear chat"
                  >
                    Clear
                  </button>
                )}
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold tandeo-warm-card">
                  {chatMessages.length}
                </span>
              </div>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {chatMessages.length === 0 && (
                <div className="text-[11px] text-[var(--text-muted)] py-2 space-y-1.5">
                  <div>Post a team note or run a live project command:</div>
                  <div className="flex flex-wrap gap-1">
                    {['/status', '/specs', '/tasks', '/git'].map((cmd) => (
                      <button
                        key={cmd}
                        type="button"
                        onClick={() => void sendChatMessage(cmd)}
                        className="px-2 py-0.5 rounded-full glass-panel-subtle text-[10px] font-mono text-[var(--text-primary)] hover:border-[var(--glass-border-hover)]"
                      >
                        {cmd}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {chatMessages.map((msg) => {
                const isSelf = msg.senderId === selfMemberId;
                const sender = snapshot.members.find((m) => m.id === msg.senderId);
                if (msg.kind === 'voice') {
                  const playing = playingVoiceId === msg.id;
                  return (
                    <div key={msg.id} className="flex items-center gap-2">
                      <div
                        className="w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-[10px] font-bold text-zinc-900"
                        style={{ backgroundColor: sender?.accentColor ?? '#a3e635' }}
                      >
                        {sender?.avatarInitials ?? 'TV'}
                      </div>
                      <div className="flex-1 flex items-center gap-1.5 px-2 py-1.5 rounded-xl glass-panel-subtle">
                        <button
                          type="button"
                          onClick={() => setPlayingVoiceId(playing ? null : msg.id)}
                          className="w-5 h-5 rounded-full tandeo-pill-active flex items-center justify-center shrink-0"
                        >
                          {playing ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5 ml-0.5" />}
                        </button>
                        <div className="flex-1 flex items-center gap-0.5 h-3">
                          {[3, 6, 4, 8, 5, 9, 4, 7, 5, 3, 6, 4].map((h, i) => (
                            <span
                              key={i}
                              className={`flex-1 rounded-full transition-all ${
                                playing ? 'bg-[var(--accent-strong)] animate-pulse' : 'bg-[var(--text-muted)]/40'
                              }`}
                              style={{ height: `${h * 1.2}px` }}
                            />
                          ))}
                        </div>
                        <span className="text-[9px] font-mono text-[var(--text-muted)]">
                          0:{String(msg.durationSec ?? 9).padStart(2, '0')}
                        </span>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={msg.id}
                    className={`flex items-end gap-1.5 ${isSelf ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isSelf && (
                      <div
                        className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center text-[9px] font-bold text-zinc-900"
                        style={{ backgroundColor: sender?.accentColor ?? '#f5c6a5' }}
                      >
                        {sender?.avatarInitials ?? 'TM'}
                      </div>
                    )}
                    <div
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] leading-snug max-w-[85%] ${
                        isSelf
                          ? 'tandeo-warm-card font-medium'
                          : 'glass-panel-subtle text-[var(--text-primary)]'
                      }`}
                    >
                      {msg.content}
                    </div>
                  </div>
                );
              })}

              {typingMember && (
                <div className="text-[10px] italic text-[var(--text-muted)] px-1">{typingMember}...</div>
              )}
              <div ref={chatEndRef} />
            </div>

            <form onSubmit={handleChatSend} className="flex items-center gap-1.5 pt-1">
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Note or /develop, /status, /task..."
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-full glass-panel-subtle text-[11px] outline-none text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="w-7 h-7 rounded-full tandeo-pill-active flex items-center justify-center shrink-0"
              >
                <Send className="w-3 h-3" />
              </button>
            </form>
          </div>
        </div>

        {/* Bottom Log Out */}
        <div className="pt-2 border-t border-[var(--glass-border)]">
          <button
            type="button"
            onClick={signOut}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--glass-bg-subtle)] transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 max-w-[1440px]">
        {/* Topbar */}
        <header className="sticky top-0 z-20 px-5 lg:px-8 pt-5 pb-4 flex items-center justify-between gap-4 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl glass-panel-subtle text-[var(--text-secondary)]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-heading text-2xl lg:text-[26px] font-semibold tracking-[-0.025em] text-[var(--text-primary)] truncate">
                {meta.title}
              </h1>
              <p className="text-[13px] text-[var(--text-muted)] mt-0.5 truncate">{meta.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Cmd+K Search Pill */}
            <button
              type="button"
              onClick={() => setFinderOpen(true)}
              className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full glass-panel !rounded-full text-xs text-[var(--text-secondary)] hover:border-[var(--glass-border-hover)] transition"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Search</span>
              <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10">⌘K</kbd>
            </button>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative w-9 h-9 rounded-full glass-panel !rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <Bell className="w-4 h-4" />
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full tandeo-warm-card text-[9px] font-bold flex items-center justify-center">
                  3
                </span>
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 glass-panel p-3 space-y-2 z-50">
                  <div className="text-xs font-semibold text-[var(--text-primary)]">Notifications</div>
                  {snapshot.updates.slice(0, 3).map((u) => (
                    <div key={u.id} className="p-2 rounded-xl glass-panel-subtle text-[11px] space-y-0.5">
                      <div className="font-medium text-[var(--text-primary)]">{u.summary}</div>
                      <div className="text-[10px] text-[var(--text-muted)]">{u.updateType} · {u.commitRef ?? 'recent'}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Live Clock Pill */}
            <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-full glass-panel !rounded-full text-xs">
              <Clock className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              <div className="leading-tight">
                <div className="font-semibold text-[11px] text-[var(--text-primary)]">{formattedTime}</div>
                <div className="text-[9px] text-[var(--text-muted)]">{formattedDate}</div>
              </div>
            </div>

            {/* Weather Pill */}
            <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-full glass-panel !rounded-full text-xs">
              <Cloud className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              <div className="leading-tight">
                <div className="font-semibold text-[11px] text-[var(--text-primary)]">17°C</div>
                <div className="text-[9px] text-[var(--text-muted)]">Cloudy</div>
              </div>
            </div>

            {/* Light / Dark Theme Switch */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="flex items-center gap-1 p-1 rounded-full glass-panel !rounded-full"
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center transition ${
                  appearance.theme === 'dark' ? 'tandeo-pill-active' : 'text-[var(--text-muted)]'
                }`}
              >
                <Moon className="w-3 h-3" />
              </span>
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center transition ${
                  appearance.theme === 'light' ? 'tandeo-pill-active' : 'text-[var(--text-muted)]'
                }`}
              >
                <Sun className="w-3 h-3" />
              </span>
            </button>

            {/* Next Meeting Countdown Pill */}
            {nextMeeting && (
              <div className="hidden md:flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-full glass-panel !rounded-full">
                <div className="w-7 h-7 rounded-full bg-[var(--accent)] text-[var(--accent-ink)] flex items-center justify-center text-[10px] font-bold">
                  {snapshot.members[0]?.avatarInitials ?? 'CA'}
                </div>
                <div className="leading-tight">
                  <div className="text-[11px] font-semibold text-[var(--text-primary)]">
                    {new Date(nextMeeting.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                  <div className="text-[9px] text-[var(--text-muted)]">Starts next meeting</div>
                </div>
                <span className="font-mono text-[11px] font-semibold text-[var(--text-primary)] pl-1">
                  {formatCountdown(countdownSec)}
                </span>
              </div>
            )}
          </div>
        </header>

        {/* Page Outlet */}
        <main
          className={`flex-1 px-5 lg:px-8 pb-12 pt-1 ${
            appearance.density === 'compact' ? 'space-y-4' : 'space-y-6'
          }`}
        >
          <Outlet />
        </main>
      </div>

      {/* Floating Error Toast */}
      {errorToast && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-2.5 rounded-full bg-rose-600 text-white shadow-2xl">
          <span className="text-xs font-medium">{errorToast}</span>
          <button
            type="button"
            onClick={dismissError}
            className="text-xs opacity-80 hover:opacity-100"
            aria-label="Dismiss error"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Floating Undo Toast */}
      {undoToast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-2.5 rounded-full tandeo-dark-card shadow-2xl">
          <span className="text-xs font-medium">{undoToast.message}</span>
          <button
            type="button"
            onClick={undoToast.onUndo}
            className="px-3 py-1 rounded-full tandeo-warm-card text-xs font-semibold flex items-center gap-1"
          >
            <Undo2 className="w-3 h-3" />
            Undo
          </button>
          <button
            type="button"
            onClick={dismissUndo}
            className="text-xs opacity-60 hover:opacity-100"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <QuickActionModal open={modalOpen} onClose={() => setModalOpen(false)} />
      <CommandFinderModal open={finderOpen} onClose={() => setFinderOpen(false)} />
    </div>
  );
};