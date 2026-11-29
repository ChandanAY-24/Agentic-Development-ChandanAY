import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  Pause,
  Play,
  Plus,
  Search,
  Square,
  Video,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { QuickActionModal } from '../components/modals/QuickActionModal';

function formatTimer(sec: number): string {
  const h = String(Math.floor(sec / 3600)).padStart(2, '0');
  const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

function formatDurationMMSS(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

const WAVE_BARS = [4, 7, 5, 9, 12, 6, 10, 14, 8, 5, 11, 7, 13, 6, 9, 12, 8, 5, 10, 7, 11, 6, 8, 5];

export const MeetingsPage: React.FC = () => {
  const { snapshot, toggleMeetingActionItem } = useWorkspace();
  const [tab, setTab] = useState<'upcoming' | 'recordings' | 'notes'>('upcoming');
  const [search, setSearch] = useState('');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [playSeconds, setPlaySeconds] = useState<Record<string, number>>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [heroCountdown, setHeroCountdown] = useState(4463);
  const [joinedId, setJoinedId] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setHeroCountdown((s) => (s > 0 ? s - 1 : 4463));
      if (playingId) {
        setPlaySeconds((prev) => ({
          ...prev,
          [playingId]: (prev[playingId] ?? 0) + 1,
        }));
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [playingId]);

  const upcomingMeetings = useMemo(
    () => snapshot.meetings.filter((m) => m.status === 'upcoming'),
    [snapshot.meetings]
  );
  const recordedMeetings = useMemo(
    () =>
      snapshot.meetings
        .filter((m) => m.status === 'past' || m.recordingDurationSec)
        .filter((m) => !search.trim() || m.title.toLowerCase().includes(search.toLowerCase())),
    [snapshot.meetings, search]
  );

  const heroMeeting = upcomingMeetings[0] ?? snapshot.meetings[0];

  return (
    <div className="space-y-5">
      {/* Header Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-full glass-panel !rounded-full">
          <button
            type="button"
            onClick={() => setTab('upcoming')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition flex items-center gap-1.5 ${
              tab === 'upcoming' ? 'tandeo-pill-active' : 'text-[var(--text-secondary)]'
            }`}
          >
            Upcoming <span className="opacity-70 font-mono">{upcomingMeetings.length}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('recordings')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
              tab === 'recordings' ? 'tandeo-pill-active' : 'text-[var(--text-secondary)]'
            }`}
          >
            Recordings
          </button>
          <button
            type="button"
            onClick={() => setTab('notes')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
              tab === 'notes' ? 'tandeo-pill-active' : 'text-[var(--text-secondary)]'
            }`}
          >
            Notes &amp; actions
          </button>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="px-4 py-2 rounded-full tandeo-pill-active text-xs font-semibold flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          Schedule
        </button>
      </div>

      {/* UPCOMING TAB */}
      {tab === 'upcoming' && (
        <div className="space-y-5">
          {heroMeeting && (
            <div className="tandeo-dark-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs">
                  <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-[var(--accent)] font-semibold">
                    NEXT UP
                  </span>
                  <span className="opacity-70 font-mono">
                    TODAY · {new Date(heroMeeting.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {heroMeeting.durationMin}m · {heroMeeting.locationLabel ?? 'Video call'}
                  </span>
                </div>
                <h2 className="font-heading text-2xl font-bold">{heroMeeting.title}</h2>
                <div className="flex items-center gap-3">
                  <div className="flex -space-x-2">
                    {heroMeeting.attendeeIds.map((aid) => {
                      const mem = snapshot.members.find((m) => m.id === aid);
                      return (
                        <div
                          key={aid}
                          className="w-7 h-7 rounded-full border border-zinc-900 flex items-center justify-center text-[10px] font-bold text-zinc-900"
                          style={{ backgroundColor: mem?.accentColor ?? '#a3e635' }}
                        >
                          {mem?.avatarInitials ?? 'TM'}
                        </div>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => setJoinedId(joinedId === heroMeeting.id ? null : heroMeeting.id)}
                    className="px-4 py-1.5 rounded-full lime-glow-btn text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Video className="w-3.5 h-3.5" />
                    {joinedId === heroMeeting.id ? 'Connected' : 'Join'}
                  </button>
                </div>
              </div>
              <div className="text-left md:text-right">
                <div className="text-[11px] uppercase tracking-wider opacity-60">Starts in</div>
                <div className="font-heading font-mono text-3xl lg:text-4xl font-bold mt-1">
                  {formatTimer(heroCountdown)}
                </div>
              </div>
            </div>
          )}

          {/* Meeting Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {snapshot.meetings.map((m) => {
              const proj = snapshot.projects.find((p) => p.id === m.projectId);
              return (
                <div key={m.id} className="glass-panel p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                    <span className="font-semibold text-[var(--text-primary)]">
                      {new Date(m.scheduledAt).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })}
                    </span>
                    <span className="px-2 py-0.5 rounded-full glass-panel-subtle capitalize">{m.status}</span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-heading font-semibold text-base text-[var(--text-primary)]">
                        {m.title}
                      </div>
                      <div className="text-xs text-[var(--text-muted)] mt-0.5">
                        {proj?.name ?? 'Studio'} · {m.durationMin} min · {m.locationLabel ?? 'Video call'}
                      </div>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                      {new Date(m.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[var(--glass-border)]">
                    <div className="flex -space-x-1.5">
                      {m.attendeeIds.map((aid) => {
                        const mem = snapshot.members.find((x) => x.id === aid);
                        return (
                          <div
                            key={aid}
                            className="w-6 h-6 rounded-full border border-white dark:border-zinc-900 flex items-center justify-center text-[9px] font-bold text-zinc-900"
                            style={{ backgroundColor: mem?.accentColor ?? '#a3e635' }}
                          >
                            {mem?.avatarInitials ?? 'TM'}
                          </div>
                        );
                      })}
                    </div>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {m.actionItems.length} action items
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* RECORDINGS TAB */}
      {tab === 'recordings' && (
        <div className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search recordings..."
              className="w-full pl-9 pr-4 py-2 rounded-full glass-panel !rounded-full text-xs outline-none text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {recordedMeetings.map((m) => {
              const isPlaying = playingId === m.id;
              const elapsed = playSeconds[m.id] ?? 0;
              const totalSec = m.recordingDurationSec ?? m.durationMin * 60;
              const doneCount = (m.completedActionItems ?? []).length;
              return (
                <div key={m.id} className="glass-panel p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-heading font-semibold text-sm text-[var(--text-primary)]">
                        {m.title}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                        {m.durationMin} min · {m.locationLabel ?? 'Recording'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTab('notes')}
                      className="text-xs font-medium text-[var(--text-secondary)] hover:underline"
                    >
                      Notes
                    </button>
                  </div>

                  {/* Interactive Waveform Player */}
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setPlayingId(isPlaying ? null : m.id)}
                      className="w-10 h-10 rounded-full tandeo-pill-active flex items-center justify-center shrink-0 shadow-sm"
                    >
                      {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                    </button>
                    <div className="flex-1 flex items-center gap-1 h-8">
                      {WAVE_BARS.map((h, i) => {
                        const active = isPlaying && i <= ((elapsed * 2) % WAVE_BARS.length);
                        return (
                          <span
                            key={i}
                            className={`flex-1 rounded-full transition-all ${
                              active ? 'bg-[var(--accent-strong)]' : 'bg-[var(--text-muted)]/25'
                            }`}
                            style={{ height: `${h * 2}px` }}
                          />
                        );
                      })}
                    </div>
                    <span className="font-mono text-[11px] text-[var(--text-muted)] shrink-0">
                      {isPlaying ? formatDurationMMSS(elapsed) : formatDurationMMSS(totalSec)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[var(--glass-border)]">
                    <div className="flex -space-x-1.5">
                      {m.attendeeIds.map((aid) => {
                        const mem = snapshot.members.find((x) => x.id === aid);
                        return (
                          <div
                            key={aid}
                            className="w-6 h-6 rounded-full border border-white dark:border-zinc-900 flex items-center justify-center text-[9px] font-bold text-zinc-900"
                            style={{ backgroundColor: mem?.accentColor ?? '#a3e635' }}
                          >
                            {mem?.avatarInitials ?? 'TM'}
                          </div>
                        );
                      })}
                    </div>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {m.actionItems.length} action items · {doneCount} done
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* NOTES & ACTIONS TAB */}
      {tab === 'notes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {snapshot.meetings.map((m) => (
            <div key={m.id} className="glass-panel p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-heading font-semibold text-base text-[var(--text-primary)]">
                  {m.title}
                </h3>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">{m.durationMin}m</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{m.agenda}</p>
              <div className="space-y-1.5 pt-2 border-t border-[var(--glass-border)]">
                <div className="text-[11px] font-semibold text-[var(--text-muted)]">Action Items</div>
                {m.actionItems.map((item, idx) => {
                  const checked = (m.completedActionItems ?? []).includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleMeetingActionItem(m.id, idx)}
                      className="w-full flex items-center gap-2 text-left text-xs py-1 text-[var(--text-primary)] hover:opacity-80"
                    >
                      {checked ? (
                        <CheckSquare className="w-4 h-4 text-[var(--accent-strong)] shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                      )}
                      <span className={checked ? 'line-through opacity-60' : ''}>{item}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <QuickActionModal open={modalOpen} initialMode="meeting" onClose={() => setModalOpen(false)} />
    </div>
  );
};