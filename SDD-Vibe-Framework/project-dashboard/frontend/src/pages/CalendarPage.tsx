import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { QuickActionModal } from '../components/modals/QuickActionModal';

interface CalItem {
  id: string;
  date: string;
  title: string;
  kind: 'meeting' | 'task' | 'deadline';
  time?: string;
  meta: string;
  attendeeIds?: string[];
}

export const CalendarPage: React.FC = () => {
  const { snapshot } = useWorkspace();
  const [tab, setTab] = useState<'month' | 'week' | 'agenda'>('month');
  const today = useMemo(() => new Date(), []);
  const [selectedDay, setSelectedDay] = useState<number>(() => new Date().getDate());
  const [modalOpen, setModalOpen] = useState(false);

  const currentYm = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();

  const itemsByDay = useMemo(() => {
    const map: Record<number, CalItem[]> = {};
    const add = (day: number, item: CalItem) => {
      if (day < 1 || day > daysInMonth) return;
      map[day] = map[day] ?? [];
      map[day].push(item);
    };

    snapshot.meetings.forEach((m) => {
      const dt = new Date(m.scheduledAt);
      if (dt.getFullYear() !== today.getFullYear() || dt.getMonth() !== today.getMonth()) return;
      const d = dt.getDate();
      add(d, {
        id: m.id,
        date: `${currentYm}-${String(d).padStart(2, '0')}`,
        title: m.title,
        kind: 'meeting',
        time: dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        meta: `${m.durationMin} min · ${m.locationLabel ?? 'Video call'}`,
        attendeeIds: m.attendeeIds,
      });
    });

    snapshot.tasks.forEach((t) => {
      const parts = t.dueDate.split('-');
      const d = Number(parts[2] ?? today.getDate());
      add(d, {
        id: t.id,
        date: t.dueDate,
        title: t.title,
        kind: 'task',
        meta: `${t.estimatedHours ?? 0}h · ${t.priority} priority`,
      });
    });

    snapshot.projects.forEach((p) => {
      if (p.deadline) {
        const d = Number(p.deadline.split('-')[2] ?? today.getDate());
        add(d, {
          id: `dl-${p.id}`,
          date: p.deadline,
          title: `${p.name} deadline`,
          kind: 'deadline',
          meta: p.client ?? p.branch,
        });
      }
    });

    return map;
  }, [snapshot, currentYm, daysInMonth, today]);

  const selectedItems = itemsByDay[selectedDay] ?? [];
  const allItems = useMemo(
    () =>
      Object.entries(itemsByDay)
        .sort(([a], [b]) => Number(a) - Number(b))
        .flatMap(([day, list]) => list.map((item) => ({ day: Number(day), ...item }))),
    [itemsByDay]
  );

  return (
    <div className="space-y-5">
      {/* Top Tabs + Legend + Schedule */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-full glass-panel !rounded-full">
          {(['month', 'week', 'agenda'] as const).map((t) => (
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

        <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)]">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-zinc-900 dark:bg-zinc-100" />
            Meeting
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[var(--accent-strong)]" />
            Task due
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full border border-[var(--text-primary)]" />
            Deadline
          </span>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="px-4 py-2 rounded-full tandeo-pill-active text-xs font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Schedule
          </button>
        </div>
      </div>

      {/* Main Split: Calendar + Right Selected Day Drawer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 glass-panel p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading font-semibold text-base text-[var(--text-primary)]">
              {today.toLocaleDateString([], { month: 'long', year: 'numeric' })}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedDay((d) => Math.max(1, d - 1))}
                className="p-1.5 rounded-full glass-panel-subtle"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedDay(29)}
                className="px-3 py-1 rounded-full glass-panel-subtle text-xs font-medium"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setSelectedDay((d) => Math.min(30, d + 1))}
                className="p-1.5 rounded-full glass-panel-subtle"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {tab === 'month' && (
            <div className="grid grid-cols-7 gap-2">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                <div key={d} className="text-center text-[11px] font-medium text-[var(--text-muted)] pb-1">
                  {d}
                </div>
              ))}
              {Array.from({ length: 6 }, (_, i) => (
                <div key={`empty-${i}`} className="min-h-[82px]" />
              ))}
              {Array.from({ length: 30 }, (_, i) => i + 1).map((day) => {
                const list = itemsByDay[day] ?? [];
                const active = selectedDay === day;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDay(day)}
                    className={`min-h-[82px] p-2 rounded-2xl text-left flex flex-col justify-between transition border ${
                      active
                        ? 'border-[var(--text-primary)] bg-[var(--glass-bg-elevated)] shadow-sm'
                        : 'border-[var(--glass-border)] glass-panel-subtle hover:border-[var(--glass-border-hover)]'
                    }`}
                  >
                    <span className={`text-xs font-semibold ${active ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'}`}>
                      {day}
                    </span>
                    <div className="space-y-1 w-full">
                      {list.slice(0, 2).map((ev) => (
                        <div
                          key={ev.id}
                          className={`px-1.5 py-0.5 rounded-md text-[9px] font-medium truncate ${
                            ev.kind === 'meeting'
                              ? 'tandeo-pill-active'
                              : ev.kind === 'task'
                              ? 'tandeo-warm-card'
                              : 'border border-[var(--glass-border)]'
                          }`}
                        >
                          {ev.title}
                        </div>
                      ))}
                      {list.length > 2 && (
                        <div className="text-[9px] text-[var(--text-muted)]">+{list.length - 2} more</div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'week' && (
            <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
              {[24, 25, 26, 27, 28, 29, 30].map((day) => {
                const list = itemsByDay[day] ?? [];
                return (
                  <div
                    key={day}
                    onClick={() => setSelectedDay(day)}
                    className={`p-3 rounded-2xl min-h-[240px] cursor-pointer space-y-2 border ${
                      selectedDay === day ? 'border-[var(--text-primary)]' : 'border-[var(--glass-border)] glass-panel-subtle'
                    }`}
                  >
                    <div className="text-xs font-bold text-center">{day} Nov</div>
                    {list.map((ev) => (
                      <div key={ev.id} className="p-2 rounded-xl glass-panel text-[10px] font-medium">
                        {ev.title}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'agenda' && (
            <div className="space-y-2">
              {allItems.map((ev) => (
                <div
                  key={ev.id}
                  onClick={() => setSelectedDay(ev.day)}
                  className="p-3 rounded-xl glass-panel-subtle flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-semibold text-[var(--text-primary)]">{ev.title}</div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {ev.day} Nov · {ev.meta}
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full glass-panel text-[10px] capitalize">{ev.kind}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Selected Day Detail Panel */}
        <div className="lg:col-span-4 glass-panel p-5 space-y-4 h-fit">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-heading font-semibold text-base text-[var(--text-primary)]">
                {selectedDay} {today.toLocaleDateString([], { month: 'short', year: 'numeric' })}
              </div>
              <div className="text-xs text-[var(--text-muted)]">{selectedItems.length} items</div>
            </div>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="px-3 py-1.5 rounded-full tandeo-pill-active text-xs font-semibold flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              Meeting
            </button>
          </div>

          {selectedItems.length === 0 ? (
            <div className="py-12 text-center text-xs text-[var(--text-muted)]">
              No meetings or deadlines scheduled for {selectedDay} Nov.
            </div>
          ) : (
            <div className="space-y-2.5">
              {selectedItems.map((ev) => (
                <div key={ev.id} className="p-3.5 rounded-2xl glass-panel-subtle space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">{ev.title}</span>
                    {ev.time && <span className="font-mono text-[11px] text-[var(--text-muted)]">{ev.time}</span>}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">{ev.meta}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <QuickActionModal open={modalOpen} initialMode="meeting" onClose={() => setModalOpen(false)} />
    </div>
  );
};