import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { MeetingProvider, Priority, TaskStatus, TokenTier } from '../../types';
import { GlassDatePicker, GlassTimePicker } from '../ui/GlassDateTimePicker';

export type QuickActionMode = 'task' | 'project' | 'meeting' | 'update' | 'token';

interface QuickActionModalProps {
  open: boolean;
  initialMode?: QuickActionMode;
  defaultProjectId?: string;
  onClose: () => void;
}

export const QuickActionModal: React.FC<QuickActionModalProps> = ({
  open,
  initialMode = 'task',
  defaultProjectId,
  onClose,
}) => {
  const {
    snapshot,
    addProjectUpdate,
    logTokenEvent,
    createProject,
    createTask,
    createMeeting,
    toggleMeetingsEnabled,
  } = useWorkspace();
  const { projects, members, settings } = snapshot;

  const [mode, setMode] = useState<QuickActionMode>(initialMode);

  useEffect(() => {
    if (open) setMode(initialMode);
  }, [open, initialMode]);

  // Task form
  const [taskTitle, setTaskTitle] = useState('');
  const [taskProjectId, setTaskProjectId] = useState(defaultProjectId ?? projects[0]?.id ?? 'proj-1');
  const [taskAssigneeId, setTaskAssigneeId] = useState(members[0]?.id ?? 'mem-1');
  const [taskStatus, setTaskStatus] = useState<TaskStatus>('backlog');
  const [taskPriority, setTaskPriority] = useState<Priority>('medium');
  const [taskDue, setTaskDue] = useState(() => new Date().toISOString().slice(0, 10));
  const [taskHours, setTaskHours] = useState(8);

  // Meeting form
  const [meetTitle, setMeetTitle] = useState('');
  const [meetProjectId, setMeetProjectId] = useState(defaultProjectId ?? projects[0]?.id ?? 'proj-1');
  const [meetDatePart, setMeetDatePart] = useState(() => new Date().toISOString().slice(0, 10));
  const [meetTimePart, setMeetTimePart] = useState('14:00');
  const [meetDuration, setMeetDuration] = useState(30);
  const [meetAgenda, setMeetAgenda] = useState('');
  const [meetProvider, setMeetProvider] = useState<MeetingProvider>('google_meet');
  const [meetUrl, setMeetUrl] = useState('');
  const [meetPasscode, setMeetPasscode] = useState('');
  const [meetAutoProvision, setMeetAutoProvision] = useState(false);
  const [meetEmbeddable, setMeetEmbeddable] = useState(false);
  const [meetPresentation, setMeetPresentation] = useState(false);

  // Update form
  const [updProjectId, setUpdProjectId] = useState(projects[0]?.id ?? 'proj-1');
  const [updType, setUpdType] = useState<'commit' | 'spec' | 'milestone' | 'release'>('commit');
  const [updSummary, setUpdSummary] = useState('');
  const [updRef, setUpdRef] = useState('');

  // Token event form
  const [tokProjectId, setTokProjectId] = useState(projects[0]?.id ?? 'proj-1');
  const [tokModel, setTokModel] = useState(settings.modelPricing[0]?.model ?? 'gemini-2.5-flash-lite');
  const [tokTier, setTokTier] = useState<TokenTier>('lean');
  const [tokCommand, setTokCommand] = useState('/implement-ca-agent');
  const [tokInput, setTokInput] = useState(12000);
  const [tokOutput, setTokOutput] = useState(2400);
  const [tokCached, setTokCached] = useState(6000);

  // Project form
  const DOMAIN_PRESETS: Record<string, { label: string; stack: string }> = {
    saas: { label: 'SaaS & Web Apps', stack: 'TypeScript, React, Node.js, PostgreSQL' },
    ecommerce: { label: 'E-commerce & Brand', stack: 'Next.js, Stripe, PostgreSQL, SEO/GEO' },
    app: { label: 'Software & App (Mobile/Desktop)', stack: 'Flutter / Electron, TypeScript, SQLite' },
    agents: { label: 'Agents Creations', stack: 'Python, LangGraph, MCP, ADLC Evals' },
    llm: { label: 'LLMs Model Making, Fine-Tuning & Feature Mapping', stack: 'Python, PyTorch, PEFT/LoRA, Feast, vLLM' },
    aiml: { label: 'AI / ML Development', stack: 'Python, scikit-learn, PyTorch, MLflow, Feast' },
    genai: { label: 'Generative AI Development', stack: 'Python, RAG, Vector DB, Structured Outputs, Evals' },
    automation: { label: 'AI Automations', stack: 'Python, Webhooks, Cron/Queue, MCP, HITL Gates' },
    cv: { label: 'Computer Vision (CV)', stack: 'Python, PyTorch, OpenCV, ONNX/TensorRT' },
    os: { label: 'Operating System (OS) & Systems', stack: 'Rust / C, QEMU, HAL, Memory Safety' },
  };
  const [projDomain, setProjDomain] = useState('saas');
  const [projName, setProjName] = useState('');
  const [projClient, setProjClient] = useState('');
  const [projRepo, setProjRepo] = useState('D:/CONTRIBUTION/');
  const [projBranch, setProjBranch] = useState('main');
  const [projStack, setProjStack] = useState(DOMAIN_PRESETS.saas.stack);

  useEffect(() => {
    if (defaultProjectId) {
      setTaskProjectId(defaultProjectId);
      setMeetProjectId(defaultProjectId);
    }
  }, [defaultProjectId]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'task' && taskTitle.trim()) {
      await createTask({
        projectId: taskProjectId,
        assigneeId: taskAssigneeId,
        title: taskTitle.trim(),
        status: taskStatus,
        priority: taskPriority,
        dueDate: taskDue,
        estimatedTokens: Number(taskHours) * 2000,
        tier: 'standard',
        estimatedHours: Number(taskHours),
      });
      setTaskTitle('');
      onClose();
    } else if (mode === 'meeting' && meetTitle.trim()) {
      if (!settings.meetingsEnabled) return;
      const providerLabels: Record<MeetingProvider, string> = {
        google_meet: 'Google Meet',
        zoom: 'Zoom',
        webex: 'Cisco Webex',
        custom: 'Custom Meet App',
      };
      await createMeeting({
        projectId: meetProjectId,
        title: meetTitle.trim(),
        scheduledAt: new Date(`${meetDatePart}T${meetTimePart || '09:00'}`).toISOString(),
        durationMin: Number(meetDuration),
        status: 'upcoming',
        agenda: meetAgenda.trim() || 'Studio sync and review',
        attendeeIds: members.slice(0, 3).map((m) => m.id),
        sessionTokens: 8000,
        actionItems: ['Share summary notes in Studio Chat'],
        locationLabel: providerLabels[meetProvider],
        provider: meetProvider,
        meetingUrl: meetUrl.trim(),
        passcode: meetPasscode.trim(),
        embeddable: meetProvider === 'custom' ? meetEmbeddable : false,
        presentationMode: meetPresentation,
        autoProvision: meetAutoProvision && !meetUrl.trim(),
      });
      setMeetTitle('');
      setMeetAgenda('');
      setMeetUrl('');
      setMeetPasscode('');
      setMeetAutoProvision(false);
      setMeetEmbeddable(false);
      setMeetPresentation(false);
      onClose();
    } else if (mode === 'update' && updSummary.trim()) {
      await addProjectUpdate(updProjectId, {
        authorId: members[0]?.id ?? 'mem-1',
        updateType: updType,
        summary: updSummary.trim(),
        commitRef: updRef.trim() || undefined,
      });
      setUpdSummary('');
      setUpdRef('');
      onClose();
    } else if (mode === 'token') {
      await logTokenEvent({
        projectId: tokProjectId,
        memberId: members[0]?.id ?? 'mem-1',
        model: tokModel,
        tier: tokTier,
        command: tokCommand,
        inputTokens: Number(tokInput),
        outputTokens: Number(tokOutput),
        cachedTokens: Number(tokCached),
      });
      onClose();
    } else if (mode === 'project' && projName.trim()) {
      await createProject({
        name: projName.trim(),
        client: projClient.trim() || 'Internal Studio',
        description: `[${DOMAIN_PRESETS[projDomain]?.label ?? 'Universal'}] Developer tracked project`,
        repoPath: projRepo.trim(),
        branch: projBranch.trim() || 'main',
        techStack: projStack.split(',').map((s) => s.trim()).filter(Boolean),
        specStatus: 'PROTOTYPE',
        status: 'active',
        progress: 10,
        budgetHours: 320,
        loggedHours: 0,
        color: '#a3e635',
      });
      setProjName('');
      setProjClient('');
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="glass-panel w-full max-w-lg p-6 space-y-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(['task', 'project', 'meeting', 'update', 'token'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setMode(tab)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize transition ${
                  mode === tab
                    ? 'tandeo-pill-active'
                    : 'glass-panel-subtle text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full glass-panel-subtle text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'task' && (
            <>
              <input
                required
                autoFocus
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="Task title (e.g. Card freeze modal)"
                className="w-full px-3.5 py-2.5 rounded-xl glass-panel-subtle text-sm outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={taskProjectId}
                  onChange={(e) => setTaskProjectId(e.target.value)}
                  className="px-3 py-2 rounded-xl glass-panel-subtle text-xs outline-none"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
                <select
                  value={taskAssigneeId}
                  onChange={(e) => setTaskAssigneeId(e.target.value)}
                  className="px-3 py-2 rounded-xl glass-panel-subtle text-xs outline-none"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
                <select
                  value={taskStatus}
                  onChange={(e) => setTaskStatus(e.target.value as TaskStatus)}
                  className="px-3 py-2 rounded-xl glass-panel-subtle text-xs outline-none"
                >
                  <option value="backlog">To do</option>
                  <option value="in_progress">In progress</option>
                  <option value="review">In review</option>
                  <option value="done">Done</option>
                </select>
                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value as Priority)}
                  className="px-3 py-2 rounded-xl glass-panel-subtle text-xs outline-none"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
                <GlassDatePicker value={taskDue} onChange={setTaskDue} align="left" />
                <input
                  type="number"
                  min={1}
                  value={taskHours}
                  onChange={(e) => setTaskHours(Number(e.target.value))}
                  placeholder="Est. hours"
                  className="px-3 py-2 rounded-xl glass-panel-subtle text-xs outline-none"
                />
              </div>
            </>
          )}

          {mode === 'meeting' && (
            !settings.meetingsEnabled ? (
              <div className="p-4 rounded-2xl glass-panel-subtle space-y-3 text-center">
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  Meeting features are disabled by default
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  Turn ON Meeting features to schedule Google Meet, Zoom, Cisco Webex, or System-Defined Custom Meet rooms.
                </div>
                <button
                  type="button"
                  onClick={() => void toggleMeetingsEnabled(true)}
                  className="px-4 py-2 rounded-full lime-glow-btn text-xs font-semibold"
                >
                  Turn ON Meeting Features
                </button>
              </div>
            ) : (
              <>
                <input
                  required
                  autoFocus
                  value={meetTitle}
                  onChange={(e) => setMeetTitle(e.target.value)}
                  placeholder="Meeting title (e.g. Harbor design crit)"
                  className="w-full px-3.5 py-2.5 rounded-xl glass-panel-subtle text-sm outline-none"
                />
                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: 'google_meet', label: 'Google Meet' },
                      { id: 'zoom', label: 'Zoom' },
                      { id: 'webex', label: 'Cisco Webex' },
                      { id: 'custom', label: 'Custom Meet' },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setMeetProvider(p.id)}
                      className={`py-2 px-2 rounded-xl text-[11px] font-semibold transition ${
                        meetProvider === p.id ? 'tandeo-pill-active' : 'glass-panel-subtle text-[var(--text-secondary)]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-[var(--text-muted)]">Project</label>
                    <select
                      value={meetProjectId}
                      onChange={(e) => setMeetProjectId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl glass-panel-subtle text-xs outline-none"
                    >
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-[var(--text-muted)]">Duration</label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[15, 30, 45, 60].map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => setMeetDuration(mins)}
                          className={`py-2 rounded-xl text-[11px] font-semibold transition ${
                            meetDuration === mins
                              ? 'tandeo-pill-active'
                              : 'glass-panel-subtle text-[var(--text-secondary)]'
                          }`}
                        >
                          {mins}m
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 relative">
                  <GlassDatePicker
                    label="Calendar Date"
                    value={meetDatePart}
                    onChange={setMeetDatePart}
                    align="left"
                  />
                  <GlassTimePicker
                    label="Start Time"
                    value={meetTimePart}
                    onChange={setMeetTimePart}
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <input
                    value={meetUrl}
                    onChange={(e) => setMeetUrl(e.target.value)}
                    placeholder={
                      meetProvider === 'google_meet'
                        ? 'https://meet.google.com/xxx-xxxx-xxx or code'
                        : meetProvider === 'zoom'
                          ? 'https://zoom.us/j/... or Meeting ID'
                          : meetProvider === 'webex'
                            ? 'https://company.webex.com/meet/...'
                            : 'System-defined HTTPS Meet URL'
                    }
                    className="col-span-2 px-3.5 py-2 rounded-xl glass-panel-subtle text-xs font-mono outline-none"
                  />
                  <input
                    value={meetPasscode}
                    onChange={(e) => setMeetPasscode(e.target.value)}
                    placeholder="Passcode (opt)"
                    className="px-3 py-2 rounded-xl glass-panel-subtle text-xs font-mono outline-none"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-4 text-[11px] text-[var(--text-secondary)]">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={meetAutoProvision}
                      onChange={(e) => setMeetAutoProvision(e.target.checked)}
                      className="accent-[var(--accent-strong)]"
                    />
                    Auto-generate link (if configured)
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={meetPresentation}
                      onChange={(e) => setMeetPresentation(e.target.checked)}
                      className="accent-[var(--accent-strong)]"
                    />
                    Presentation mode
                  </label>
                  {meetProvider === 'custom' && (
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={meetEmbeddable}
                        onChange={(e) => setMeetEmbeddable(e.target.checked)}
                        className="accent-[var(--accent-strong)]"
                      />
                      Embed in dashboard
                    </label>
                  )}
                </div>
                <textarea
                  rows={2}
                  value={meetAgenda}
                  onChange={(e) => setMeetAgenda(e.target.value)}
                  placeholder="Agenda & discussion points..."
                  className="w-full px-3.5 py-2.5 rounded-xl glass-panel-subtle text-xs outline-none"
                />
              </>
            )
          )}

          {mode === 'project' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  autoFocus
                  value={projName}
                  onChange={(e) => setProjName(e.target.value)}
                  placeholder="Project name"
                  className="px-3.5 py-2.5 rounded-xl glass-panel-subtle text-sm outline-none"
                />
                <input
                  value={projClient}
                  onChange={(e) => setProjClient(e.target.value)}
                  placeholder="Client / Studio"
                  className="px-3.5 py-2.5 rounded-xl glass-panel-subtle text-sm outline-none"
                />
              </div>
              <select
                aria-label="Universal Project Domain Track"
                value={projDomain}
                onChange={(e) => {
                  const next = e.target.value;
                  setProjDomain(next);
                  if (DOMAIN_PRESETS[next]) setProjStack(DOMAIN_PRESETS[next].stack);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl glass-panel-subtle text-xs outline-none"
              >
                {Object.entries(DOMAIN_PRESETS).map(([key, cfg]) => (
                  <option key={key} value={key}>
                    {cfg.label} ({key})
                  </option>
                ))}
              </select>
              <input
                value={projRepo}
                onChange={(e) => setProjRepo(e.target.value)}
                placeholder="Local repo path"
                className="w-full px-3.5 py-2.5 rounded-xl glass-panel-subtle text-xs font-mono outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  value={projBranch}
                  onChange={(e) => setProjBranch(e.target.value)}
                  placeholder="Branch (main)"
                  className="px-3.5 py-2 rounded-xl glass-panel-subtle text-xs font-mono outline-none"
                />
                <input
                  value={projStack}
                  onChange={(e) => setProjStack(e.target.value)}
                  placeholder="React, TypeScript"
                  className="px-3.5 py-2 rounded-xl glass-panel-subtle text-xs outline-none"
                />
              </div>
            </>
          )}

          {mode === 'update' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={updProjectId}
                  onChange={(e) => setUpdProjectId(e.target.value)}
                  className="px-3 py-2 rounded-xl glass-panel-subtle text-xs outline-none"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
                <select
                  value={updType}
                  onChange={(e) => setUpdType(e.target.value as 'commit' | 'spec' | 'milestone' | 'release')}
                  className="px-3 py-2 rounded-xl glass-panel-subtle text-xs outline-none"
                >
                  <option value="commit">Commit</option>
                  <option value="spec">Spec Transition</option>
                  <option value="milestone">Milestone</option>
                  <option value="release">Release</option>
                </select>
              </div>
              <textarea
                required
                rows={2}
                value={updSummary}
                onChange={(e) => setUpdSummary(e.target.value)}
                placeholder="Update summary..."
                className="w-full px-3.5 py-2.5 rounded-xl glass-panel-subtle text-xs outline-none"
              />
              <input
                value={updRef}
                onChange={(e) => setUpdRef(e.target.value)}
                placeholder="Commit hash or tag (optional)"
                className="w-full px-3.5 py-2 rounded-xl glass-panel-subtle text-xs font-mono outline-none"
              />
            </>
          )}

          {mode === 'token' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={tokProjectId}
                  onChange={(e) => setTokProjectId(e.target.value)}
                  className="px-3 py-2 rounded-xl glass-panel-subtle text-xs outline-none"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
                <select
                  value={tokTier}
                  onChange={(e) => setTokTier(e.target.value as TokenTier)}
                  className="px-3 py-2 rounded-xl glass-panel-subtle text-xs outline-none"
                >
                  <option value="lean">Lean-Burn</option>
                  <option value="standard">Standard</option>
                  <option value="full">Full-Potential</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={tokModel}
                  onChange={(e) => setTokModel(e.target.value)}
                  className="px-3 py-2 rounded-xl glass-panel-subtle text-xs outline-none"
                >
                  {settings.modelPricing.map((m) => (
                    <option key={m.model} value={m.model}>{m.model}</option>
                  ))}
                </select>
                <input
                  value={tokCommand}
                  onChange={(e) => setTokCommand(e.target.value)}
                  placeholder="/implement-ca-agent"
                  className="px-3 py-2 rounded-xl glass-panel-subtle text-xs font-mono outline-none"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  value={tokInput}
                  onChange={(e) => setTokInput(Number(e.target.value))}
                  placeholder="Input"
                  className="px-3 py-2 rounded-xl glass-panel-subtle text-xs font-mono outline-none"
                />
                <input
                  type="number"
                  value={tokOutput}
                  onChange={(e) => setTokOutput(Number(e.target.value))}
                  placeholder="Output"
                  className="px-3 py-2 rounded-xl glass-panel-subtle text-xs font-mono outline-none"
                />
                <input
                  type="number"
                  value={tokCached}
                  onChange={(e) => setTokCached(Number(e.target.value))}
                  placeholder="Cached"
                  className="px-3 py-2 rounded-xl glass-panel-subtle text-xs font-mono outline-none"
                />
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full glass-panel-subtle text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mode === 'meeting' && !settings.meetingsEnabled}
              className="px-5 py-2 rounded-full lime-glow-btn text-xs font-semibold disabled:opacity-40"
            >
              Save {mode}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};