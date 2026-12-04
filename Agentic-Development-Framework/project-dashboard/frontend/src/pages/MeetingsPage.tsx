import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckSquare,
  Copy,
  ExternalLink,
  Link2,
  Maximize2,
  Minimize2,
  MonitorUp,
  Pause,
  Play,
  Plus,
  Power,
  Search,
  Sparkles,
  Square,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { Meeting, MeetingProvider } from '../types';
import { QuickActionModal } from '../components/modals/QuickActionModal';

function formatTimer(sec: number): string {
  const safe = Math.max(0, sec);
  const h = String(Math.floor(safe / 3600)).padStart(2, '0');
  const m = String(Math.floor((safe % 3600) / 60)).padStart(2, '0');
  const s = String(safe % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

function formatDurationMMSS(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

const PROVIDER_LABELS: Record<MeetingProvider, string> = {
  google_meet: 'Google Meet',
  zoom: 'Zoom',
  webex: 'Cisco Webex',
  custom: 'Custom Meet',
};

const WAVE_BARS = [4, 7, 5, 9, 12, 6, 10, 14, 8, 5, 11, 7, 13, 6, 9, 12, 8, 5, 10, 7, 11, 6, 8, 5];

export const MeetingsPage: React.FC = () => {
  const { snapshot, toggleMeetingActionItem, toggleMeetingsEnabled, updateMeeting, provisionMeeting, deleteMeeting } =
    useWorkspace();
  const meetingsEnabled = Boolean(snapshot.settings.meetingsEnabled);

  const [tab, setTab] = useState<'upcoming' | 'recordings' | 'notes'>('upcoming');
  const [search, setSearch] = useState('');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [playSeconds, setPlaySeconds] = useState<Record<string, number>>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Inline link attach editor state
  const [editingLinkId, setEditingLinkId] = useState<string | null>(null);
  const [editProvider, setEditProvider] = useState<MeetingProvider>('google_meet');
  const [editUrl, setEditUrl] = useState('');
  const [editPasscode, setEditPasscode] = useState('');
  const [editPresentation, setEditPresentation] = useState(false);
  const [editEmbeddable, setEditEmbeddable] = useState(false);

  // Embedded room & Presentation stage drawer state
  const [activeRoom, setActiveRoom] = useState<{ meeting: Meeting; mode: 'embed' | 'presentation' } | null>(null);
  const [stageFullscreen, setStageFullscreen] = useState(false);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
      if (playingId) {
        setPlaySeconds((prev) => ({
          ...prev,
          [playingId]: (prev[playingId] ?? 0) + 1,
        }));
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [playingId]);

  useEffect(() => {
    if (screenVideoRef.current && screenStream) {
      screenVideoRef.current.srcObject = screenStream;
    }
  }, [screenStream]);

  const stopScreenShare = () => {
    if (screenStream) {
      screenStream.getTracks().forEach((t) => t.stop());
      setScreenStream(null);
    }
  };

  const closeStage = () => {
    stopScreenShare();
    setActiveRoom(null);
    setStageFullscreen(false);
  };

  const startScreenShare = async () => {
    try {
      stopScreenShare();
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      stream.getVideoTracks()[0]?.addEventListener('ended', () => setScreenStream(null));
      setScreenStream(stream);
    } catch {
      // User cancelled screen share prompt
    }
  };

  const upcomingMeetings = useMemo(
    () => snapshot.meetings.filter((m) => m.status === 'upcoming'),
    [snapshot.meetings]
  );
  const recordedMeetings = useMemo(
    () =>
      snapshot.meetings
        .filter((m) => m.status === 'past' || m.recordingDurationSec || m.recordingUrl)
        .filter((m) => !search.trim() || m.title.toLowerCase().includes(search.toLowerCase())),
    [snapshot.meetings, search]
  );

  const heroMeeting = upcomingMeetings[0] ?? snapshot.meetings[0];
  const heroCountdown = heroMeeting
    ? Math.max(0, Math.floor((new Date(heroMeeting.scheduledAt).getTime() - nowMs) / 1000))
    : 0;

  const handleJoinMeeting = (m: Meeting) => {
    if (m.meetingUrl) {
      if (m.provider === 'custom' && m.embeddable) {
        setActiveRoom({ meeting: m, mode: m.presentationMode ? 'presentation' : 'embed' });
      } else {
        window.open(m.meetingUrl, '_blank', 'noopener,noreferrer');
      }
      return;
    }
    setEditingLinkId(m.id);
    setEditProvider(m.provider ?? 'google_meet');
    setEditUrl(m.meetingUrl ?? '');
    setEditPasscode(m.passcode ?? '');
    setEditPresentation(Boolean(m.presentationMode));
    setEditEmbeddable(Boolean(m.embeddable));
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
  };

  return (
    <div className="space-y-5">
      {/* Header Tabs + ON/OFF Toggle */}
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

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void toggleMeetingsEnabled(!meetingsEnabled)}
            className={`px-4 py-2 rounded-full tandeo-pill-active text-xs font-semibold flex items-center gap-1.5 transition ${
              meetingsEnabled ? '' : 'opacity-80'
            }`}
            title="Enable or disable Meeting features"
          >
            <Power className="w-3.5 h-3.5" />
            Meetings: {meetingsEnabled ? 'ON' : 'OFF'}
          </button>

          {meetingsEnabled && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="px-4 py-2 rounded-full tandeo-pill-active text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Schedule
            </button>
          )}
        </div>
      </div>

      {/* DEFAULT DISABLED STATE */}
      {!meetingsEnabled ? (
        <div className="glass-panel p-8 text-center space-y-4 max-w-2xl mx-auto">
          <div className="w-12 h-12 rounded-2xl glass-panel-subtle mx-auto flex items-center justify-center text-[var(--text-muted)]">
            <Video className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-heading text-lg font-bold text-[var(--text-primary)]">
              Meeting Features Are Disabled by Default
            </h2>
            <p className="text-xs text-[var(--text-secondary)] max-w-lg mx-auto leading-relaxed">
              Video conferencing integrations (Google Meet, Zoom, Cisco Webex, System-Defined Custom Meet, and
              Presentation Mode) stay off until you need them. Turn them on anytime to schedule, attach links, or
              present demos.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void toggleMeetingsEnabled(true)}
            className="px-5 py-2.5 rounded-full lime-glow-btn text-xs font-semibold inline-flex items-center gap-2"
          >
            <Power className="w-3.5 h-3.5" />
            Turn ON Meeting Features
          </button>
        </div>
      ) : (
        <>
          {/* UPCOMING TAB */}
          {tab === 'upcoming' && (
            <div className="space-y-5">
              {heroMeeting && (
                <div className="tandeo-dark-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-[var(--accent)] font-semibold">
                        NEXT UP
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-white/85 font-semibold">
                        {PROVIDER_LABELS[heroMeeting.provider ?? 'custom']}
                      </span>
                      {heroMeeting.presentationMode && (
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 font-semibold flex items-center gap-1">
                          <MonitorUp className="w-3 h-3" />
                          Presentation
                        </span>
                      )}
                      <span className="opacity-70 font-mono">
                        {new Date(heroMeeting.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ·{' '}
                        {heroMeeting.durationMin}m
                      </span>
                    </div>
                    <h2 className="font-heading text-2xl font-bold">{heroMeeting.title}</h2>
                    <div className="flex flex-wrap items-center gap-3">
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
                        onClick={() => handleJoinMeeting(heroMeeting)}
                        className="px-4 py-1.5 rounded-full lime-glow-btn text-xs font-semibold flex items-center gap-1.5"
                      >
                        {heroMeeting.meetingUrl ? (
                          heroMeeting.provider === 'custom' && heroMeeting.embeddable ? (
                            <Video className="w-3.5 h-3.5" />
                          ) : (
                            <ExternalLink className="w-3.5 h-3.5" />
                          )
                        ) : (
                          <Link2 className="w-3.5 h-3.5" />
                        )}
                        {heroMeeting.meetingUrl ? 'Join Meeting' : 'Attach Meet Link'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveRoom({ meeting: heroMeeting, mode: 'presentation' })}
                        className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-xs font-semibold flex items-center gap-1.5"
                      >
                        <MonitorUp className="w-3.5 h-3.5" />
                        Present
                      </button>
                      {heroMeeting.passcode && (
                        <button
                          type="button"
                          onClick={() => handleCopy(`pass-${heroMeeting.id}`, heroMeeting.passcode ?? '')}
                          className="px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-mono flex items-center gap-1"
                        >
                          <Copy className="w-3 h-3" />
                          {copiedId === `pass-${heroMeeting.id}` ? 'Copied' : `Pass: ${heroMeeting.passcode}`}
                        </button>
                      )}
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
                  const providerLabel = PROVIDER_LABELS[m.provider ?? 'custom'];
                  const isEditing = editingLinkId === m.id;
                  return (
                    <div key={m.id} className="glass-panel p-5 space-y-3">
                      <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                        <span className="font-semibold text-[var(--text-primary)]">
                          {new Date(m.scheduledAt).toLocaleDateString([], {
                            weekday: 'short',
                            day: 'numeric',
                            month: 'short',
                          })}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-full glass-panel-subtle text-[10px] font-semibold">
                            {providerLabel}
                          </span>
                          {m.presentationMode && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 text-[10px] font-semibold">
                              Presentation
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded-full glass-panel-subtle capitalize">{m.status}</span>
                        </div>
                      </div>

                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-heading font-semibold text-base text-[var(--text-primary)]">
                            {m.title}
                          </div>
                          <div className="text-xs text-[var(--text-muted)] mt-0.5">
                            {proj?.name ?? 'Studio'} · {m.durationMin} min · {m.locationLabel ?? providerLabel}
                          </div>
                        </div>
                        <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                          {new Date(m.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      {/* Join / Present / Attach Controls */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleJoinMeeting(m)}
                          className="px-3 py-1.5 rounded-full tandeo-pill-active text-[11px] font-semibold flex items-center gap-1.5"
                        >
                          {m.meetingUrl ? (
                            m.provider === 'custom' && m.embeddable ? (
                              <Video className="w-3 h-3" />
                            ) : (
                              <ExternalLink className="w-3 h-3" />
                            )
                          ) : (
                            <Link2 className="w-3 h-3" />
                          )}
                          {m.meetingUrl ? 'Join' : 'Attach Link'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveRoom({ meeting: m, mode: 'presentation' })}
                          className="px-3 py-1.5 rounded-full glass-panel-subtle text-[11px] font-semibold flex items-center gap-1.5"
                        >
                          <MonitorUp className="w-3 h-3" />
                          Present
                        </button>
                        {m.meetingUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingLinkId(isEditing ? null : m.id);
                              setEditProvider(m.provider ?? 'google_meet');
                              setEditUrl(m.meetingUrl ?? '');
                              setEditPasscode(m.passcode ?? '');
                              setEditPresentation(Boolean(m.presentationMode));
                              setEditEmbeddable(Boolean(m.embeddable));
                            }}
                            className="px-2.5 py-1.5 rounded-full glass-panel-subtle text-[11px] text-[var(--text-muted)]"
                          >
                            Edit link
                          </button>
                        )}
                        {m.passcode && (
                          <button
                            type="button"
                            onClick={() => handleCopy(`card-pass-${m.id}`, m.passcode ?? '')}
                            className="px-2.5 py-1 rounded-full glass-panel-subtle text-[10px] font-mono flex items-center gap-1"
                          >
                            <Copy className="w-3 h-3" />
                            {copiedId === `card-pass-${m.id}` ? 'Copied' : `Pass: ${m.passcode}`}
                          </button>
                        )}
                      </div>

                      {/* Inline Link Editor */}
                      {isEditing && (
                        <div className="p-3 rounded-xl glass-panel-subtle space-y-2.5 text-xs">
                          <div className="grid grid-cols-2 gap-2">
                            <select
                              value={editProvider}
                              onChange={(e) => setEditProvider(e.target.value as MeetingProvider)}
                              className="px-2.5 py-1.5 rounded-lg glass-panel text-xs outline-none"
                            >
                              <option value="google_meet">Google Meet</option>
                              <option value="zoom">Zoom</option>
                              <option value="webex">Cisco Webex</option>
                              <option value="custom">Custom Meet App</option>
                            </select>
                            <input
                              value={editPasscode}
                              onChange={(e) => setEditPasscode(e.target.value)}
                              placeholder="Passcode (optional)"
                              className="px-2.5 py-1.5 rounded-lg glass-panel text-xs font-mono outline-none"
                            />
                          </div>
                          <input
                            value={editUrl}
                            onChange={(e) => setEditUrl(e.target.value)}
                            placeholder="https://... or Google Meet code / Zoom ID"
                            className="w-full px-2.5 py-1.5 rounded-lg glass-panel text-xs font-mono outline-none"
                          />
                          <div className="flex flex-wrap items-center gap-3 text-[11px]">
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={editPresentation}
                                onChange={(e) => setEditPresentation(e.target.checked)}
                              />
                              Presentation mode
                            </label>
                            {editProvider === 'custom' && (
                              <label className="flex items-center gap-1.5 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={editEmbeddable}
                                  onChange={(e) => setEditEmbeddable(e.target.checked)}
                                />
                                Embed in dashboard
                              </label>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                await updateMeeting(m.id, {
                                  provider: editProvider,
                                  meetingUrl: editUrl,
                                  passcode: editPasscode,
                                  locationLabel: PROVIDER_LABELS[editProvider],
                                  presentationMode: editPresentation,
                                  embeddable: editProvider === 'custom' ? editEmbeddable : false,
                                });
                                setEditingLinkId(null);
                              }}
                              className="px-3 py-1 rounded-full lime-glow-btn text-[11px] font-semibold"
                            >
                              Save Link
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await provisionMeeting(m.id, editProvider, editPresentation);
                                setEditingLinkId(null);
                              }}
                              className="px-3 py-1 rounded-full glass-panel text-[11px] font-semibold flex items-center gap-1"
                            >
                              <Sparkles className="w-3 h-3" />
                              Auto-Generate
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingLinkId(null)}
                              className="px-2.5 py-1 rounded-full text-[11px] text-[var(--text-muted)]"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}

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
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-[var(--text-muted)]">
                            {m.actionItems.length} action items
                          </span>
                          <button
                            type="button"
                            onClick={() => void deleteMeeting(m.id)}
                            title="Delete meeting"
                            className="p-1 rounded-full glass-panel-subtle text-[var(--text-muted)] hover:text-rose-500"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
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

                      {m.recordingUrl ? (
                        <a
                          href={m.recordingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3.5 py-2 rounded-xl glass-panel-subtle text-xs font-semibold flex items-center justify-between hover:border-[var(--glass-border-hover)]"
                        >
                          <span>Open Cloud Recording</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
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
                      )}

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
                    <h3 className="font-heading font-semibold text-base text-[var(--text-primary)]">{m.title}</h3>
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
        </>
      )}

      {/* EMBEDDED ROOM & PRESENTATION STAGE DRAWER */}
      {activeRoom && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`glass-panel overflow-hidden flex flex-col ${
              stageFullscreen ? 'w-full h-full' : 'w-full max-w-5xl h-[82vh]'
            }`}
          >
            <div className="px-5 py-3 border-b border-[var(--glass-border)] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full tandeo-pill-active text-[11px] font-semibold">
                  {activeRoom.mode === 'presentation' ? 'Presentation Stage' : 'Embedded Meet'}
                </span>
                <span className="font-heading font-semibold text-sm text-[var(--text-primary)]">
                  {activeRoom.meeting.title}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void (screenStream ? stopScreenShare() : startScreenShare())}
                  className="px-3 py-1.5 rounded-full lime-glow-btn text-xs font-semibold flex items-center gap-1.5"
                >
                  <MonitorUp className="w-3.5 h-3.5" />
                  {screenStream ? 'Stop Screen Share' : 'Share Screen / Present'}
                </button>
                {activeRoom.meeting.meetingUrl && (
                  <a
                    href={activeRoom.meeting.meetingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-full glass-panel-subtle text-xs font-semibold flex items-center gap-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open External
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setStageFullscreen((s) => !s)}
                  className="p-1.5 rounded-full glass-panel-subtle"
                  title="Toggle fullscreen"
                >
                  {stageFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={closeStage}
                  className="p-1.5 rounded-full glass-panel-subtle"
                  title="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 grid grid-cols-1 lg:grid-cols-4 min-h-0">
              <div className="lg:col-span-3 bg-zinc-950 flex items-center justify-center min-h-0">
                {screenStream ? (
                  <video ref={screenVideoRef} autoPlay playsInline className="w-full h-full object-contain" />
                ) : activeRoom.meeting.provider === 'custom' &&
                  activeRoom.meeting.embeddable &&
                  activeRoom.meeting.meetingUrl ? (
                  <iframe
                    src={activeRoom.meeting.meetingUrl}
                    title={activeRoom.meeting.title}
                    className="w-full h-full border-0"
                    sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
                    allow="camera; microphone; display-capture; fullscreen"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="p-8 text-center text-white/80 space-y-3 max-w-md">
                    <MonitorUp className="w-10 h-10 mx-auto text-[var(--accent)]" />
                    <div className="font-heading text-base font-semibold">Presentation Stage Ready</div>
                    <p className="text-xs text-white/60">
                      Click <strong>Share Screen / Present</strong> above to preview your presentation or demo, or
                      open the external video call in a dedicated tab.
                    </p>
                  </div>
                )}
              </div>

              <div className="p-4 border-l border-[var(--glass-border)] overflow-y-auto space-y-3">
                <div className="text-xs font-semibold text-[var(--text-primary)]">Agenda</div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {activeRoom.meeting.agenda}
                </p>
                <div className="text-xs font-semibold text-[var(--text-primary)] pt-2 border-t border-[var(--glass-border)]">
                  Action Items
                </div>
                <div className="space-y-1">
                  {activeRoom.meeting.actionItems.map((item, idx) => {
                    const checked = (activeRoom.meeting.completedActionItems ?? []).includes(idx);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => toggleMeetingActionItem(activeRoom.meeting.id, idx)}
                        className="w-full flex items-center gap-2 text-left text-xs py-1 text-[var(--text-primary)]"
                      >
                        {checked ? (
                          <CheckSquare className="w-3.5 h-3.5 text-[var(--accent-strong)] shrink-0" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                        )}
                        <span className={checked ? 'line-through opacity-60' : ''}>{item}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <QuickActionModal open={modalOpen} initialMode="meeting" onClose={() => setModalOpen(false)} />
    </div>
  );
};
