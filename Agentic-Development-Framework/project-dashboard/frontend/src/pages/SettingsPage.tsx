import React, { useEffect, useState } from 'react';
import { CheckCircle2, Database, HelpCircle, Palette, RotateCcw, Save } from 'lucide-react';
import { PALETTES, useAppearance } from '../context/AppearanceContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { api } from '../services/api';
import { PaletteId, WorkspaceSettings } from '../types';

export const SettingsPage: React.FC = () => {
  const { appearance, updateAppearance, resetAppearance } = useAppearance();
  const { snapshot, updateSettings, resetWorkspaceData } = useWorkspace();
  const [tab, setTab] = useState<'appearance' | 'profile' | 'workspace' | 'notifications' | 'data'>('appearance');
  const [form, setForm] = useState(snapshot.settings);
  const [savedMsg, setSavedMsg] = useState('');
  const [dbTestMsg, setDbTestMsg] = useState('');

  useEffect(() => {
    setForm(snapshot.settings);
  }, [snapshot.settings]);

  const notifs = form.notifications ?? {
    mentions: true,
    meetingReminders: true,
    budgetAlerts: true,
    weeklyDigest: false,
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings(form);
    setSavedMsg('Settings saved');
    window.setTimeout(() => setSavedMsg(''), 2500);
  };

  const handleTestDb = async () => {
    try {
      const res = await api.testDbConnection(form.dbProvider, form.databaseUrl);
      setDbTestMsg(
        res.ok
          ? `Connected to ${res.provider.toUpperCase()} (${res.latencyMs}ms)`
          : `Failed: ${res.message ?? 'Unknown error'}`
      );
    } catch (err) {
      setDbTestMsg(err instanceof Error ? err.message : 'Backend offline');
    }
  };

  return (
    <div className="space-y-5">
      {/* Sub-tabs */}
      <div className="inline-flex flex-wrap items-center p-1 rounded-full glass-panel !rounded-full">
        {(
          [
            ['appearance', 'Appearance'],
            ['profile', 'Profile'],
            ['workspace', 'Workspace & DB'],
            ['notifications', 'Notifications'],
            ['data', 'Data & Help'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
              tab === id ? 'tandeo-pill-active' : 'text-[var(--text-secondary)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* APPEARANCE TAB */}
      {tab === 'appearance' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 glass-panel p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-heading font-semibold text-base text-[var(--text-primary)] flex items-center gap-2">
                  <Palette className="w-4 h-4" />
                  Live Appearance Studio
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Changes apply across the entire workspace immediately
                </p>
              </div>
              <button
                type="button"
                onClick={resetAppearance}
                className="px-3 py-1.5 rounded-full glass-panel-subtle text-xs font-medium flex items-center gap-1.5"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>

            {/* Theme */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[var(--text-secondary)]">Theme</div>
              <div className="grid grid-cols-2 gap-3">
                {(['light', 'dark'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => updateAppearance({ theme: mode })}
                    className={`p-3 rounded-2xl border text-left transition ${
                      appearance.theme === mode
                        ? 'border-[var(--accent-strong)] bg-[var(--accent-soft)]'
                        : 'border-[var(--glass-border)] glass-panel-subtle'
                    }`}
                  >
                    <div className="text-xs font-bold capitalize">{mode} Theme</div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {mode === 'light' ? 'Warm frosted alabaster glass' : 'Obsidian glass & lime glow'}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* 5 Colour Palettes */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[var(--text-secondary)]">Colour Palette (5 presets)</div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {(Object.keys(PALETTES) as PaletteId[]).map((pid) => {
                  const pal = PALETTES[pid];
                  const active = appearance.palette === pid && !appearance.customAccent;
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => updateAppearance({ palette: pid, customAccent: undefined })}
                      className={`p-2.5 rounded-2xl border text-left space-y-2 transition ${
                        active ? 'border-[var(--text-primary)]' : 'border-[var(--glass-border)] glass-panel-subtle'
                      }`}
                    >
                      <span
                        className="block w-full h-5 rounded-full"
                        style={{ backgroundColor: pal.accent }}
                      />
                      <span className="block text-[11px] font-semibold truncate">{pal.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Accent Color */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--glass-border)]">
              <div>
                <div className="text-xs font-semibold text-[var(--text-primary)]">Custom Accent Colour</div>
                <div className="text-[11px] text-[var(--text-muted)]">Pick any hex accent for buttons &amp; charts</div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={appearance.customAccent ?? PALETTES[appearance.palette].accent}
                  onChange={(e) => updateAppearance({ customAccent: e.target.value })}
                  className="w-9 h-9 rounded-lg cursor-pointer bg-transparent border-0"
                />
                {appearance.customAccent && (
                  <button
                    type="button"
                    onClick={() => updateAppearance({ customAccent: undefined })}
                    className="text-xs underline text-[var(--text-muted)]"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Typography, Glass/Solid, Roundness, Density, Calmer Motion */}
          <div className="lg:col-span-5 glass-panel p-6 space-y-5">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[var(--text-secondary)]">Surface Style</div>
              <div className="grid grid-cols-2 gap-2">
                {(['glass', 'solid'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => updateAppearance({ surface: s })}
                    className={`py-2 rounded-xl text-xs font-semibold capitalize ${
                      appearance.surface === s ? 'tandeo-pill-active' : 'glass-panel-subtle'
                    }`}
                  >
                    {s === 'glass' ? 'Frosted Glass' : 'Solid'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[var(--text-secondary)]">Heading Font</div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['jakarta', 'Jakarta'],
                    ['space', 'Space Grotesk'],
                    ['inter', 'Inter'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => updateAppearance({ headingFont: id })}
                    className={`py-2 px-2 rounded-xl text-xs font-semibold ${
                      appearance.headingFont === id ? 'tandeo-pill-active' : 'glass-panel-subtle'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[var(--text-secondary)]">Text Size</div>
              <div className="grid grid-cols-3 gap-2">
                {(['sm', 'md', 'lg'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => updateAppearance({ textSize: sz })}
                    className={`py-2 rounded-xl text-xs font-semibold uppercase ${
                      appearance.textSize === sz ? 'tandeo-pill-active' : 'glass-panel-subtle'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[var(--text-secondary)]">Roundness</div>
              <div className="grid grid-cols-3 gap-2">
                {(['sharp', 'rounded', 'pill'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => updateAppearance({ roundness: r })}
                    className={`py-2 rounded-xl text-xs font-semibold capitalize ${
                      appearance.roundness === r ? 'tandeo-pill-active' : 'glass-panel-subtle'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[var(--text-secondary)]">Density</div>
              <div className="grid grid-cols-2 gap-2">
                {(['compact', 'comfortable'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => updateAppearance({ density: d })}
                    className={`py-2 rounded-xl text-xs font-semibold capitalize ${
                      appearance.density === d ? 'tandeo-pill-active' : 'glass-panel-subtle'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between pt-2 border-t border-[var(--glass-border)] cursor-pointer">
              <div>
                <div className="text-xs font-semibold text-[var(--text-primary)]">Calmer Motion</div>
                <div className="text-[11px] text-[var(--text-muted)]">Minimize transitions and animations</div>
              </div>
              <input
                type="checkbox"
                checked={appearance.calmerMotion}
                onChange={(e) => updateAppearance({ calmerMotion: e.target.checked })}
                className="w-4 h-4 accent-[var(--accent-strong)]"
              />
            </label>
          </div>
        </div>
      )}

      {/* PROFILE & WORKSPACE/DB FORMS */}
      {(tab === 'profile' || tab === 'workspace') && (
        <form onSubmit={handleSave} className="glass-panel p-6 space-y-5 max-w-3xl">
          {tab === 'profile' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--text-secondary)]">Developer Name</label>
                <input
                  value={form.developerName}
                  onChange={(e) => setForm({ ...form, developerName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl glass-panel-subtle text-sm outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--text-secondary)]">Role</label>
                <input
                  value={form.developerRole}
                  onChange={(e) => setForm({ ...form, developerRole: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl glass-panel-subtle text-sm outline-none"
                />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-medium text-[var(--text-secondary)]">Email</label>
                <input
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl glass-panel-subtle text-sm outline-none"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  Project Codebase Path (dynamically sets workspace name)
                </label>
                <input
                  value={form.workspaceRoot}
                  onChange={(e) => setForm({ ...form, workspaceRoot: e.target.value })}
                  placeholder="D:/CONTRIBUTION/Agentic-SDD-Vibe/Agentic-Development-Framework"
                  className="w-full px-3.5 py-2.5 rounded-xl glass-panel-subtle text-sm font-mono outline-none"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">Database Adapter</label>
                  <select
                    value={form.dbProvider}
                    onChange={(e) => setForm({ ...form, dbProvider: e.target.value as 'sqlite' | 'postgres' })}
                    className="w-full px-3.5 py-2.5 rounded-xl glass-panel-subtle text-sm outline-none"
                  >
                    <option value="sqlite">SQLite (Local Default)</option>
                    <option value="postgres">PostgreSQL</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">Daily Token Budget</label>
                  <input
                    type="number"
                    value={form.dailyTokenBudget}
                    onChange={(e) => setForm({ ...form, dailyTokenBudget: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl glass-panel-subtle text-sm outline-none"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--text-secondary)]">Connection URL</label>
                <div className="flex gap-2">
                  <input
                    value={form.databaseUrl}
                    onChange={(e) => setForm({ ...form, databaseUrl: e.target.value })}
                    className="flex-1 px-3.5 py-2.5 rounded-xl glass-panel-subtle text-sm font-mono outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleTestDb}
                    className="px-4 py-2 rounded-xl glass-panel-subtle text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Database className="w-3.5 h-3.5" />
                    Test DB
                  </button>
                </div>
                {dbTestMsg && <div className="text-xs text-[var(--accent-strong)]">{dbTestMsg}</div>}
              </div>

              <div className="pt-3 border-t border-[var(--glass-border)] space-y-3">
                <label className="flex items-center justify-between cursor-pointer">
                  <div>
                    <div className="text-xs font-semibold text-[var(--text-primary)]">
                      Meeting Features (Video &amp; Presentation)
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      Disabled by default. Enable to schedule/join Google Meet, Zoom, Cisco Webex, or Custom Meet rooms.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(form.meetingsEnabled)}
                    onChange={(e) => setForm({ ...form, meetingsEnabled: e.target.checked })}
                    className="w-4 h-4 accent-[var(--accent-strong)]"
                  />
                </label>

                {form.meetingsEnabled && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[var(--text-secondary)]">
                      System-Defined Custom Meet Base URL (optional, HTTPS)
                    </label>
                    <input
                      value={form.customMeetBaseUrl ?? ''}
                      onChange={(e) => setForm({ ...form, customMeetBaseUrl: e.target.value })}
                      placeholder="https://meet.yourdomain.internal"
                      className="w-full px-3.5 py-2.5 rounded-xl glass-panel-subtle text-sm font-mono outline-none"
                    />
                  </div>
                )}

                {/* Project Chat Engine */}
                <div className="pt-4 border-t border-[var(--glass-border)] space-y-3">
                  <div>
                    <div className="text-xs font-semibold text-[var(--text-primary)]">Project Chat Engine</div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      API keys are read strictly from backend environment variables (GEMINI_API_KEY, OPENAI_API_KEY, ANTHROPIC_API_KEY, OLLAMA_BASE_URL).
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-[var(--text-secondary)]">Engine Mode</label>
                      <select
                        value={form.chatEngineMode ?? 'hybrid'}
                        onChange={(e) =>
                          setForm({ ...form, chatEngineMode: e.target.value as WorkspaceSettings['chatEngineMode'] })
                        }
                        className="w-full px-3 py-2 rounded-xl glass-panel-subtle text-xs outline-none"
                      >
                        <option value="hybrid">Hybrid (Auto)</option>
                        <option value="deterministic">Deterministic Local Only</option>
                        <option value="cli">Local CLI (AGENT_CLI_CMD)</option>
                        <option value="llm">LLM API</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-[var(--text-secondary)]">LLM Provider</label>
                      <select
                        value={form.chatLlmProvider ?? 'gemini'}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            chatLlmProvider: e.target.value as WorkspaceSettings['chatLlmProvider'],
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl glass-panel-subtle text-xs outline-none"
                      >
                        <option value="gemini">Gemini</option>
                        <option value="openai">OpenAI</option>
                        <option value="anthropic">Anthropic</option>
                        <option value="ollama">Ollama (Local)</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-[var(--text-secondary)]">Model (Optional)</label>
                      <input
                        value={form.chatLlmModel ?? ''}
                        onChange={(e) => setForm({ ...form, chatLlmModel: e.target.value })}
                        placeholder="e.g. gemini-2.5-flash"
                        className="w-full px-3 py-2 rounded-xl glass-panel-subtle text-xs font-mono outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-full lime-glow-btn text-xs font-semibold flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              Save Settings
            </button>
            {savedMsg && (
              <span className="text-xs text-[var(--accent-strong)] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {savedMsg}
              </span>
            )}
          </div>
        </form>
      )}

      {/* NOTIFICATIONS TAB */}
      {tab === 'notifications' && (
        <div className="glass-panel p-6 space-y-4 max-w-xl">
          <h3 className="font-heading font-semibold text-base">Notification Preferences</h3>
          {(
            [
              ['mentions', 'Studio chat mentions & replies'],
              ['meetingReminders', '15-minute meeting countdown alerts'],
              ['budgetAlerts', 'Dual-Budget token threshold warnings'],
              ['weeklyDigest', 'Weekly studio velocity digest'],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex items-center justify-between py-2 border-b border-[var(--glass-border)] cursor-pointer">
              <span className="text-xs font-medium">{label}</span>
              <input
                type="checkbox"
                checked={notifs[key]}
                onChange={(e) => {
                  const next = {
                    ...form,
                    notifications: { ...notifs, [key]: e.target.checked },
                  };
                  setForm(next);
                  void updateSettings(next);
                }}
                className="w-4 h-4 accent-[var(--accent-strong)]"
              />
            </label>
          ))}
        </div>
      )}

      {/* DATA & HELP TAB */}
      {tab === 'data' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-3xl">
          <div className="glass-panel p-6 space-y-3">
            <h3 className="font-heading font-semibold text-base">Sample Data Reset</h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Restore the studio workspace, Kanban board, meetings, and chat back to the clean initial dataset.
            </p>
            <button
              type="button"
              onClick={resetWorkspaceData}
              className="px-4 py-2 rounded-full tandeo-pill-active text-xs font-semibold flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset sample data
            </button>
          </div>

          <div className="glass-panel p-6 space-y-3">
            <h3 className="font-heading font-semibold text-base flex items-center gap-2">
              <HelpCircle className="w-4 h-4" />
              Keyboard Shortcuts
            </h3>
            <div className="space-y-2 text-xs text-[var(--text-secondary)]">
              <div className="flex justify-between">
                <span>Open Command Finder</span>
                <kbd className="font-mono px-2 py-0.5 rounded glass-panel-subtle">⌘K / Ctrl+K</kbd>
              </div>
              <div className="flex justify-between">
                <span>Drag &amp; Drop Tasks</span>
                <span className="font-mono">Projects Board &amp; Team Schedule</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};