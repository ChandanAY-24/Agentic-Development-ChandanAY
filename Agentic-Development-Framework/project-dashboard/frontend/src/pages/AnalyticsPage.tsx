import React, { useMemo, useState } from 'react';
import { Download, Plus, X } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { formatTokens, TierBadge } from '../components/ui/Badges';
import { TokenTier } from '../types';

export const AnalyticsPage: React.FC = () => {
  const { snapshot, telemetryTotals, logTokenEvent } = useWorkspace();
  const [tab, setTab] = useState<'productivity' | 'time' | 'reports'>('productivity');
  const [range, setRange] = useState<'daily' | 'week' | 'month' | 'year'>('daily');
  const [logOpen, setLogOpen] = useState(false);
  const [tokModel, setTokModel] = useState(snapshot.settings.modelPricing[0]?.model ?? 'gemini-3.0-flash');
  const [tokTier, setTokTier] = useState<TokenTier>('standard');
  const [tokCommand, setTokCommand] = useState('/implement-ca-agent');
  const [tokInput, setTokInput] = useState(12000);
  const [tokOutput, setTokOutput] = useState(3200);
  const [tokCached, setTokCached] = useState(2000);

  const commandBreakdown = useMemo(() => {
    const map = new Map<string, { command: string; tokens: number; costUsd: number; runs: number }>();
    for (const e of snapshot.tokenEvents) {
      const cur = map.get(e.command) ?? { command: e.command, tokens: 0, costUsd: 0, runs: 0 };
      cur.tokens += e.inputTokens + e.outputTokens;
      cur.costUsd += e.costUsd;
      cur.runs += 1;
      map.set(e.command, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.tokens - a.tokens).slice(0, 6);
  }, [snapshot.tokenEvents]);

  const shippedCount = snapshot.tasks.filter((t) => t.status === 'done').length;
  const totalTasksCount = snapshot.tasks.length;
  const completionRate = totalTasksCount > 0 ? Math.round((shippedCount / totalTasksCount) * 100) : 0;
  const totalMeetingMin = snapshot.meetings.reduce((s, m) => s + m.durationMin, 0);
  const totalTaskHours = snapshot.tasks.reduce((s, t) => s + (t.estimatedHours ?? 0), 0);

  const bars = React.useMemo(() => {
    const now = new Date();
    if (range === 'daily') {
      const todayIso = now.toISOString().slice(0, 10);
      return Array.from({ length: 8 }, (_, i) => {
        const startHour = i * 3;
        const endHour = startHour + 3;
        const label = `${String(startHour).padStart(2, '0')}h`;
        const inBucket = (isoStr: string) => {
          if (!isoStr.startsWith(todayIso)) return false;
          const h = new Date(isoStr).getHours();
          return h >= startHour && h < endHour;
        };
        const updCount = snapshot.updates.filter((u) => inBucket(u.createdAt)).length;
        const tokCount = snapshot.tokenEvents.filter((e) => inBucket(e.createdAt)).length;
        const score = Math.min(100, updCount * 25 + tokCount * 25);
        return { label, val: score, trend: score };
      });
    }
    if (range === 'week') {
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(now);
        d.setDate(now.getDate() - (6 - i));
        const iso = d.toISOString().slice(0, 10);
        const dayUpdates = snapshot.updates.filter((u) => u.createdAt.startsWith(iso)).length;
        const dayTokens = snapshot.tokenEvents
          .filter((e) => e.createdAt.startsWith(iso))
          .reduce((s, e) => s + e.inputTokens + e.outputTokens, 0);
        const score = Math.min(100, dayUpdates * 20 + (dayTokens > 0 ? 25 : 0));
        return { label: days[d.getDay()], val: score, trend: score };
      });
    }
    if (range === 'month') {
      const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const buckets = [
        { label: '1–5', min: 1, max: 5 },
        { label: '6–10', min: 6, max: 10 },
        { label: '11–15', min: 11, max: 15 },
        { label: '16–20', min: 16, max: 20 },
        { label: '21–25', min: 21, max: 25 },
        { label: '26+', min: 26, max: 31 },
      ];
      return buckets.map((b) => {
        const inBucket = (isoStr: string) => {
          if (!isoStr.startsWith(ym)) return false;
          const day = new Date(isoStr).getDate();
          return day >= b.min && day <= b.max;
        };
        const mUpdates = snapshot.updates.filter((u) => inBucket(u.createdAt)).length;
        const mEvents = snapshot.tokenEvents.filter((e) => inBucket(e.createdAt)).length;
        const score = Math.min(100, mUpdates * 15 + mEvents * 15);
        return { label: b.label, val: score, trend: score };
      });
    }
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return Array.from({ length: 12 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (11 - i), 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const mUpdates = snapshot.updates.filter((u) => u.createdAt.startsWith(ym)).length;
      const mEvents = snapshot.tokenEvents.filter((e) => e.createdAt.startsWith(ym)).length;
      const score = Math.min(100, mUpdates * 8 + mEvents * 10);
      return { label: months[d.getMonth()], val: score, trend: score };
    });
  }, [range, snapshot.updates, snapshot.tokenEvents]);

  const exportCsv = () => {
    const header = 'Command,Model,Tier,InputTokens,OutputTokens,CachedTokens,CostUSD\n';
    const rows = snapshot.tokenEvents
      .map((e) => `${e.command},${e.model},${e.tier},${e.inputTokens},${e.outputTokens},${e.cachedTokens},${e.costUsd}`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'project-dashboard-telemetry-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-full glass-panel !rounded-full">
          {(['productivity', 'time', 'reports'] as const).map((t) => (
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
          onClick={() => setLogOpen(true)}
          className="px-4 py-2 rounded-full tandeo-pill-active text-xs font-semibold flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          Log Token Event
        </button>
      </div>

      {/* PRODUCTIVITY TAB */}
      {tab === 'productivity' && (
        <div className="space-y-5">
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="glass-panel p-5 space-y-2">
              <div className="text-xs text-[var(--text-muted)]">Completion rate</div>
              <div className="font-heading text-3xl font-bold text-[var(--text-primary)]">{completionRate}%</div>
              <div className="text-xs text-[var(--text-muted)]">
                {snapshot.updates.length} git & spec updates
              </div>
            </div>

            <div className="glass-panel p-5 space-y-2">
              <div className="text-xs text-[var(--text-muted)]">Estimated task hours</div>
              <div className="font-heading text-3xl font-bold text-[var(--text-primary)]">{totalTaskHours} h</div>
              <div className="text-xs text-[var(--text-muted)]">
                across {totalTasksCount} tracked tasks
              </div>
            </div>

            <div className="glass-panel p-5 space-y-2">
              <div className="text-xs text-[var(--text-muted)]">Tasks shipped</div>
              <div className="font-heading text-3xl font-bold text-[var(--text-primary)]">{shippedCount}</div>
              <div className="text-xs text-[var(--text-muted)]">of {snapshot.tasks.length} on the books</div>
            </div>

            <div className="tandeo-dark-card p-5 space-y-2">
              <div className="text-xs opacity-75">In meetings</div>
              <div className="font-heading text-3xl font-bold">{(totalMeetingMin / 60).toFixed(1)} h</div>
              <div className="text-xs opacity-75">{snapshot.meetings.length} scheduled syncs</div>
            </div>
          </div>

          {/* Dark Productivity + Hours Logged */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 tandeo-dark-card p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-heading font-semibold text-base">Productivity</div>
                  <div className="text-xs opacity-70">Score out of 100 · estimate shipped per person-week</div>
                </div>
                <div className="inline-flex items-center p-1 rounded-full bg-white/10">
                  {(
                    [
                      ['daily', 'Daily'],
                      ['week', 'Week'],
                      ['month', 'Month'],
                      ['year', 'Year'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setRange(id)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
                        range === id ? 'tandeo-warm-card' : 'opacity-70 hover:opacity-100'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative h-52 flex items-end justify-between gap-2 pt-6">
                <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 500 180" preserveAspectRatio="none">
                  <path
                    d={bars
                      .map((d, i) => `${i === 0 ? 'M' : 'L'} ${24 + (i * 452) / Math.max(1, bars.length - 1)} ${160 - d.trend * 1.35}`)
                      .join(' ')}
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </svg>
                {bars.map((b, idx) => (
                  <div key={b.label} className="flex-1 flex flex-col items-center gap-2 z-10">
                    <div className="w-full max-w-[32px] h-36 flex items-end justify-center">
                      <div
                        className={`w-full rounded-full transition-all duration-300 ${
                          idx === bars.length - 1 ? 'border border-white/30 bg-white/10' : 'bg-[#f4f3ef]'
                        }`}
                        style={{ height: `${b.val}%` }}
                      />
                    </div>
                    <span className="text-[10px] opacity-70">{b.label}</span>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-4 text-[11px] opacity-80">
                <span>● This year</span>
                <span className="text-[var(--accent)]">● Last year</span>
              </div>
            </div>

            {/* Activity & Updates Area Chart */}
            <div className="lg:col-span-5 glass-panel p-6 flex flex-col justify-between space-y-4">
              <div>
                <h3 className="font-heading font-semibold text-base text-[var(--text-primary)]">Activity velocity</h3>
                <p className="text-xs text-[var(--text-muted)]">Commits, spec updates &amp; token events ({range})</p>
              </div>
              <svg viewBox="0 0 360 150" className="w-full h-44">
                <defs>
                  <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--accent-strong)" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="var(--accent-strong)" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                {(() => {
                  const pts = bars.map((b, i) => {
                    const x = 10 + (i * 340) / Math.max(1, bars.length - 1);
                    const y = 135 - Math.round((b.val / 100) * 110);
                    return { x, y };
                  });
                  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                  const areaPath = `${linePath} L 350 140 L 10 140 Z`;
                  return (
                    <>
                      <path d={areaPath} fill="url(#areaGrad)" />
                      <path d={linePath} fill="none" stroke="var(--accent-strong)" strokeWidth="2.5" />
                    </>
                  );
                })()}
              </svg>
              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                <span>{bars[0]?.label ?? ''}</span>
                <span>{bars[Math.floor(bars.length / 2)]?.label ?? ''}</span>
                <span>{bars[bars.length - 1]?.label ?? ''}</span>
              </div>
            </div>
          </div>

          {/* Dual-Budget Token Telemetry Hub */}
          <div className="glass-panel p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-heading font-semibold text-base text-[var(--text-primary)]">
                  Dual-Budget Token Telemetry
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  {formatTokens(telemetryTotals.totalTokens)} total tokens · ${telemetryTotals.totalCostUsd.toFixed(3)} USD
                </p>
              </div>
              <span className="px-3 py-1 rounded-full tandeo-warm-card text-xs font-semibold">
                {telemetryTotals.leanPct}% Lean-Burn Efficiency
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { label: 'Lean-Burn (Lite/Fast)', tokens: telemetryTotals.leanTokens, color: '#34d399' },
                { label: 'Standard (UI & Components)', tokens: telemetryTotals.standardTokens, color: '#a3e635' },
                { label: 'Full-Potential (Architecture & TDD)', tokens: telemetryTotals.fullTokens, color: '#c084fc' },
              ].map((tier) => {
                const pct = telemetryTotals.totalTokens
                  ? Math.round((tier.tokens / telemetryTotals.totalTokens) * 100)
                  : 0;
                return (
                  <div key={tier.label} className="p-4 rounded-2xl glass-panel-subtle space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--text-primary)]">{tier.label}</span>
                      <span className="font-mono font-bold">{pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: tier.color }} />
                    </div>
                    <div className="text-[11px] font-mono text-[var(--text-muted)]">
                      {formatTokens(tier.tokens)} tokens
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TIME TAB */}
      {tab === 'time' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="glass-panel p-5 space-y-4">
            <h3 className="font-heading font-semibold text-base text-[var(--text-primary)]">Workload &amp; tokens by person</h3>
            <div className="space-y-3">
              {snapshot.members.map((m) => {
                const memberTokens = snapshot.tokenEvents
                  .filter((e) => e.memberId === m.id)
                  .reduce((s, e) => s + e.inputTokens + e.outputTokens, 0);
                const memberTasks = snapshot.tasks.filter((t) => t.assigneeId === m.id).length;
                const hours = m.loggedHours ?? 0;
                const barPct =
                  hours > 0
                    ? Math.min(100, (hours / 40) * 100)
                    : Math.min(100, memberTasks * 20 + (memberTokens > 0 ? 25 : 0));
                return (
                  <div key={m.id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-[var(--text-primary)]">{m.name}</span>
                      <span className="font-mono text-[var(--text-muted)]">
                        {hours}h · {memberTasks} tasks · {formatTokens(memberTokens)} tok
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${barPct}%`, backgroundColor: m.accentColor }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="glass-panel p-5 space-y-4">
            <h3 className="font-heading font-semibold text-base text-[var(--text-primary)]">Progress by project</h3>
            <div className="space-y-3">
              {snapshot.projects.map((p) => {
                const projTokens = snapshot.tokenEvents
                  .filter((e) => e.projectId === p.id)
                  .reduce((s, e) => s + e.inputTokens + e.outputTokens, 0);
                return (
                  <div key={p.id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-[var(--text-primary)]">{p.name}</span>
                      <span className="font-mono text-[var(--text-muted)]">
                        {p.progress}% · {formatTokens(projTokens)} tok
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${p.progress}%`, backgroundColor: p.color ?? 'var(--accent-strong)' }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* REPORTS TAB */}
      {tab === 'reports' && (
        <div className="space-y-5">
          {commandBreakdown.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {commandBreakdown.map((item) => (
                <div key={item.command} className="glass-panel p-4 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-[var(--text-primary)]">{item.command}</span>
                    <span className="text-[10px] text-[var(--text-muted)]">{item.runs} runs</span>
                  </div>
                  <div className="font-heading text-xl font-bold text-[var(--text-primary)]">
                    {formatTokens(item.tokens)} tok
                  </div>
                  <div className="text-[11px] font-mono text-[var(--text-muted)]">
                    ${item.costUsd.toFixed(4)} USD
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="glass-panel p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-heading font-semibold text-base text-[var(--text-primary)]">
                  Studio &amp; Telemetry Reports
                </h3>
                <p className="text-xs text-[var(--text-muted)]">Per-command model usage and USD cost breakdown</p>
              </div>
              <button
                type="button"
                onClick={exportCsv}
                className="px-4 py-2 rounded-full tandeo-pill-active text-xs font-semibold flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--glass-border)] text-[var(--text-muted)]">
                    <th className="py-2.5 px-3">Command</th>
                    <th className="py-2.5 px-3">Model</th>
                    <th className="py-2.5 px-3">Tier</th>
                    <th className="py-2.5 px-3 text-right">Input</th>
                    <th className="py-2.5 px-3 text-right">Output</th>
                    <th className="py-2.5 px-3 text-right">Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--glass-border)]">
                  {snapshot.tokenEvents.map((e) => (
                    <tr key={e.id}>
                      <td className="py-3 px-3 font-mono font-semibold text-[var(--text-primary)]">{e.command}</td>
                      <td className="py-3 px-3 text-[var(--text-secondary)]">{e.model}</td>
                      <td className="py-3 px-3"><TierBadge tier={e.tier} /></td>
                      <td className="py-3 px-3 text-right font-mono">{formatTokens(e.inputTokens)}</td>
                      <td className="py-3 px-3 text-right font-mono">{formatTokens(e.outputTokens)}</td>
                      <td className="py-3 px-3 text-right font-mono font-semibold">${e.costUsd.toFixed(4)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Log Token Event Modal */}
      {logOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={() => setLogOpen(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              await logTokenEvent({
                projectId: snapshot.projects[0]?.id ?? 'proj-workspace',
                memberId: snapshot.members[0]?.id ?? 'mem-lead',
                model: tokModel,
                tier: tokTier,
                command: tokCommand.trim() || '/implement-ca-agent',
                inputTokens: Number(tokInput) || 0,
                outputTokens: Number(tokOutput) || 0,
                cachedTokens: Number(tokCached) || 0,
              });
              setLogOpen(false);
            }}
            className="glass-panel w-full max-w-md p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-bold text-[var(--text-primary)]">Log Token Event</h3>
              <button type="button" onClick={() => setLogOpen(false)} className="p-1 rounded-full glass-panel-subtle">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-medium text-[var(--text-secondary)]">Model</label>
                <select
                  value={tokModel}
                  onChange={(e) => {
                    const m = e.target.value;
                    setTokModel(m);
                    const rule = snapshot.settings.modelPricing.find((p) => p.model === m);
                    if (rule) setTokTier(rule.tier);
                  }}
                  className="w-full px-3 py-2 rounded-xl glass-panel-subtle outline-none text-[var(--text-primary)]"
                >
                  {snapshot.settings.modelPricing.map((p) => (
                    <option key={p.model} value={p.model}>
                      {p.model} ({p.tier})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-medium text-[var(--text-secondary)]">Tier</label>
                  <select
                    value={tokTier}
                    onChange={(e) => setTokTier(e.target.value as TokenTier)}
                    className="w-full px-3 py-2 rounded-xl glass-panel-subtle outline-none text-[var(--text-primary)]"
                  >
                    <option value="lean">lean</option>
                    <option value="standard">standard</option>
                    <option value="full">full</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-[var(--text-secondary)]">Command</label>
                  <input
                    value={tokCommand}
                    onChange={(e) => setTokCommand(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl glass-panel-subtle font-mono outline-none text-[var(--text-primary)]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <label className="font-medium text-[var(--text-secondary)]">Input</label>
                  <input
                    type="number"
                    min={0}
                    value={tokInput}
                    onChange={(e) => setTokInput(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl glass-panel-subtle font-mono outline-none text-[var(--text-primary)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-[var(--text-secondary)]">Output</label>
                  <input
                    type="number"
                    min={0}
                    value={tokOutput}
                    onChange={(e) => setTokOutput(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl glass-panel-subtle font-mono outline-none text-[var(--text-primary)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-[var(--text-secondary)]">Cached</label>
                  <input
                    type="number"
                    min={0}
                    value={tokCached}
                    onChange={(e) => setTokCached(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl glass-panel-subtle font-mono outline-none text-[var(--text-primary)]"
                  />
                </div>
              </div>
            </div>
            <button type="submit" className="w-full py-2.5 rounded-full tandeo-pill-active text-xs font-semibold">
              Save Telemetry Event
            </button>
          </form>
        </div>
      )}
    </div>
  );
};