import React, { useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Clock } from 'lucide-react';

interface GlassDatePickerProps {
  value: string; // YYYY-MM-DD
  onChange: (isoDate: string) => void;
  label?: string;
  align?: 'left' | 'right';
}

export const GlassDatePicker: React.FC<GlassDatePickerProps> = ({
  value,
  onChange,
  label,
  align = 'left',
}) => {
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(() => {
    const base = value ? new Date(`${value}T00:00:00`) : new Date();
    const valid = Number.isNaN(base.getTime()) ? new Date() : base;
    return { year: valid.getFullYear(), month: valid.getMonth() };
  });

  const displayDate = value
    ? new Date(`${value}T00:00:00`).toLocaleDateString([], {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'Pick date';

  const firstDay = new Date(viewMonth.year, viewMonth.month, 1).getDay();
  const offset = (firstDay + 6) % 7; // Monday = 0
  const daysInMonth = new Date(viewMonth.year, viewMonth.month + 1, 0).getDate();
  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-1 relative">
      {label && <label className="block text-[11px] font-medium text-[var(--text-muted)]">{label}</label>}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full px-3 py-2 rounded-xl glass-panel-subtle text-xs font-medium flex items-center justify-between text-[var(--text-primary)] hover:border-[var(--glass-border-hover)]"
      >
        <span className="flex items-center gap-2 truncate">
          <Calendar className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
          <span className="truncate">{displayDate}</span>
        </span>
        <span className="text-[10px] font-mono text-[var(--text-muted)] ml-2 shrink-0">Pick</span>
      </button>

      {open && (
        <div
          className={`absolute ${
            align === 'right' ? 'right-0' : 'left-0'
          } top-full mt-1.5 z-40 w-72 glass-panel p-3 space-y-2.5 shadow-xl`}
        >
          <div className="flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={() =>
                setViewMonth((prev) =>
                  prev.month === 0
                    ? { year: prev.year - 1, month: 11 }
                    : { year: prev.year, month: prev.month - 1 }
                )
              }
              className="p-1.5 rounded-lg glass-panel-subtle hover:opacity-80 shrink-0"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <div className="flex items-center gap-1.5 flex-1 justify-center">
              <select
                value={viewMonth.month}
                onChange={(e) => setViewMonth((prev) => ({ ...prev, month: Number(e.target.value) }))}
                className="px-2 py-1 rounded-lg glass-panel-subtle text-xs font-semibold outline-none"
                aria-label="Select month"
              >
                {Array.from({ length: 12 }, (_, mIdx) => (
                  <option key={mIdx} value={mIdx}>
                    {new Date(2026, mIdx, 1).toLocaleDateString([], { month: 'short' })}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1970}
                max={2100}
                value={viewMonth.year}
                onChange={(e) => {
                  const yr = Number(e.target.value);
                  if (Number.isFinite(yr) && yr >= 1970 && yr <= 2100) {
                    setViewMonth((prev) => ({ ...prev, year: yr }));
                  }
                }}
                className="w-16 px-2 py-1 rounded-lg glass-panel-subtle text-xs font-mono text-center outline-none"
                aria-label="Select year"
              />
            </div>
            <button
              type="button"
              onClick={() =>
                setViewMonth((prev) =>
                  prev.month === 11
                    ? { year: prev.year + 1, month: 0 }
                    : { year: prev.year, month: prev.month + 1 }
                )
              }
              className="p-1.5 rounded-lg glass-panel-subtle hover:opacity-80 shrink-0"
              aria-label="Next month"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-[var(--text-muted)]">
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, idx) => (
              <span key={idx}>{d}</span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {Array.from({ length: offset }, (_, i) => (
              <span key={`empty-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }, (_, idx) => {
              const day = idx + 1;
              const iso = `${viewMonth.year}-${String(viewMonth.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const isSelected = value === iso;
              const isToday = todayIso === iso;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => {
                    onChange(iso);
                    setOpen(false);
                  }}
                  className={`h-7 rounded-lg text-[11px] font-mono transition ${
                    isSelected
                      ? 'tandeo-pill-active font-bold'
                      : isToday
                        ? 'ring-1 ring-[var(--accent-strong)] text-[var(--text-primary)]'
                        : 'glass-panel-subtle text-[var(--text-primary)] hover:opacity-80'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

interface GlassTimePickerProps {
  value: string; // HH:mm
  onChange: (hhmm: string) => void;
  label?: string;
}

const TIME_SLOTS_24H = [
  ...Array.from({ length: 48 }, (_, idx) => {
    const h = Math.floor(idx / 2);
    const m = idx % 2 === 0 ? '00' : '30';
    return `${String(h).padStart(2, '0')}:${m}`;
  }),
  '23:59',
];

export const GlassTimePicker: React.FC<GlassTimePickerProps> = ({ value, onChange, label }) => {
  const [open, setOpen] = useState(false);
  const [hhInit, mmInit] = (value || '14:00').split(':').map(Number);
  const [customHour12, setCustomHour12] = useState(() => (hhInit % 12 === 0 ? 12 : hhInit % 12));
  const [customMinute, setCustomMinute] = useState(() => (Number.isFinite(mmInit) ? mmInit : 0));
  const [customPeriod, setCustomPeriod] = useState<'AM' | 'PM'>(() => (hhInit >= 12 ? 'PM' : 'AM'));

  const [hh, mm] = (value || '14:00').split(':').map(Number);
  const period = hh >= 12 ? 'PM' : 'AM';
  const h12 = hh % 12 === 0 ? 12 : hh % 12;

  return (
    <div className="space-y-1 relative">
      {label && <label className="block text-[11px] font-medium text-[var(--text-muted)]">{label}</label>}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full px-3 py-2 rounded-xl glass-panel-subtle text-xs font-mono flex items-center justify-between text-[var(--text-primary)] hover:border-[var(--glass-border-hover)]"
      >
        <span className="flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 text-[var(--text-muted)]" />
          <span>{`${h12}:${String(mm).padStart(2, '0')} ${period} (${value})`}</span>
        </span>
        <span className="text-[10px] text-[var(--text-muted)]">Pick</span>
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1.5 z-40 w-72 glass-panel p-3 space-y-3 shadow-xl">
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
              Custom Time (e.g. 3:15 PM)
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={1}
                max={12}
                value={customHour12}
                onChange={(e) => setCustomHour12(Math.min(12, Math.max(1, Number(e.target.value) || 1)))}
                className="w-12 px-2 py-1.5 rounded-lg glass-panel-subtle text-xs font-mono text-center outline-none"
                aria-label="Hour"
              />
              <span className="text-xs font-mono text-[var(--text-muted)]">:</span>
              <input
                type="number"
                min={0}
                max={59}
                value={String(customMinute).padStart(2, '0')}
                onChange={(e) => setCustomMinute(Math.min(59, Math.max(0, Number(e.target.value) || 0)))}
                className="w-12 px-2 py-1.5 rounded-lg glass-panel-subtle text-xs font-mono text-center outline-none"
                aria-label="Minute"
              />
              <div className="inline-flex rounded-lg glass-panel-subtle p-0.5">
                {(['AM', 'PM'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setCustomPeriod(p)}
                    className={`px-2 py-1 rounded-md text-[10px] font-semibold transition ${
                      customPeriod === p ? 'tandeo-pill-active' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  const h24 =
                    customPeriod === 'AM'
                      ? customHour12 === 12
                        ? 0
                        : customHour12
                      : customHour12 === 12
                        ? 12
                        : customHour12 + 12;
                  onChange(`${String(h24).padStart(2, '0')}:${String(customMinute).padStart(2, '0')}`);
                  setOpen(false);
                }}
                className="px-2.5 py-1.5 rounded-lg tandeo-pill-active text-[11px] font-semibold"
              >
                Set
              </button>
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-[var(--glass-border)]">
            <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
              Quick Slots (00:00 – 23:59)
            </div>
            <div className="grid grid-cols-4 gap-1.5 max-h-40 overflow-y-auto pr-0.5">
              {TIME_SLOTS_24H.map((slot) => {
                const active = value === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => {
                      const [sh, sm] = slot.split(':').map(Number);
                      setCustomPeriod(sh >= 12 ? 'PM' : 'AM');
                      setCustomHour12(sh % 12 === 0 ? 12 : sh % 12);
                      setCustomMinute(sm);
                      onChange(slot);
                      setOpen(false);
                    }}
                    className={`py-1.5 rounded-lg text-[11px] font-mono transition ${
                      active
                        ? 'tandeo-pill-active font-bold'
                        : 'glass-panel-subtle text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
