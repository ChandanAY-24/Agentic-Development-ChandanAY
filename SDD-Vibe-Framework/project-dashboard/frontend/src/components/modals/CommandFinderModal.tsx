import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  FolderKanban,
  Moon,
  Search,
  Sun,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useAppearance } from '../../context/AppearanceContext';

interface CommandFinderModalProps {
  open: boolean;
  onClose: () => void;
}

export const CommandFinderModal: React.FC<CommandFinderModalProps> = ({ open, onClose }) => {
  const navigate = useNavigate();
  const { snapshot } = useWorkspace();
  const { appearance, toggleTheme } = useAppearance();
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const items: Array<{ id: string; group: string; title: string; subtitle: string; action: () => void }> = [];

    const routes = [
      { to: '/home', label: 'Home', sub: 'Day at a glance & telemetry pulse' },
      { to: '/projects', label: 'Projects', sub: 'Board, Tasks & Timeline' },
      { to: '/meetings', label: 'Meetings', sub: 'Upcoming, Recordings & Notes' },
      { to: '/team', label: 'Team', sub: 'Overview, Members, Workload & Time Tracker' },
      { to: '/analytics', label: 'Analytics', sub: 'Productivity, Time & Token Telemetry' },
      { to: '/calendar', label: 'Calendar', sub: 'Month, Week & Agenda' },
      { to: '/settings', label: 'Settings', sub: 'Appearance, DB Adapter & Budgets' },
    ];

    routes.forEach((r) => {
      if (!q || r.label.toLowerCase().includes(q) || r.sub.toLowerCase().includes(q)) {
        items.push({
          id: `nav-${r.to}`,
          group: 'Pages',
          title: r.label,
          subtitle: r.sub,
          action: () => {
            navigate(r.to);
            onClose();
          },
        });
      }
    });

    snapshot.projects.forEach((p) => {
      if (!q || p.name.toLowerCase().includes(q) || (p.client ?? '').toLowerCase().includes(q)) {
        items.push({
          id: p.id,
          group: 'Projects',
          title: p.name,
          subtitle: `${p.client ?? p.branch} · ${p.progress}%`,
          action: () => {
            navigate('/projects');
            onClose();
          },
        });
      }
    });

    snapshot.tasks.forEach((t) => {
      if (!q || t.title.toLowerCase().includes(q)) {
        items.push({
          id: t.id,
          group: 'Tasks',
          title: t.title,
          subtitle: `${t.status.replace('_', ' ')} · ${t.dueDate}`,
          action: () => {
            navigate('/projects');
            onClose();
          },
        });
      }
    });

    snapshot.workspaceContext?.commands.forEach((cmd) => {
      if (!q || cmd.command.toLowerCase().includes(q) || cmd.description.toLowerCase().includes(q)) {
        items.push({
          id: `cmd-${cmd.command}`,
          group: 'SDD-Vibe Commands',
          title: cmd.command,
          subtitle: cmd.description,
          action: () => {
            navigator.clipboard?.writeText(cmd.command).catch(() => {});
            onClose();
          },
        });
      }
    });

    snapshot.meetings.forEach((m) => {
      if (!q || m.title.toLowerCase().includes(q)) {
        items.push({
          id: m.id,
          group: 'Meetings',
          title: m.title,
          subtitle: `${m.durationMin}m · ${m.status}`,
          action: () => {
            navigate('/meetings');
            onClose();
          },
        });
      }
    });

    snapshot.members.forEach((mem) => {
      if (!q || mem.name.toLowerCase().includes(q) || mem.role.toLowerCase().includes(q)) {
        items.push({
          id: mem.id,
          group: 'Team',
          title: mem.name,
          subtitle: mem.role,
          action: () => {
            navigate('/team');
            onClose();
          },
        });
      }
    });

    return items.slice(0, 12);
  }, [query, snapshot, navigate, onClose]);

  if (!open) return null;

  const groupIcon = (group: string) => {
    if (group === 'Projects') return <FolderKanban className="w-3.5 h-3.5" />;
    if (group === 'Meetings') return <Video className="w-3.5 h-3.5" />;
    if (group === 'Team') return <Users className="w-3.5 h-3.5" />;
    return <CalendarDays className="w-3.5 h-3.5" />;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/45 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl glass-panel overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--glass-border)]">
          <Search className="w-4 h-4 text-[var(--text-muted)]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects, tasks, meetings, people, or jump to a page..."
            className="flex-1 bg-transparent text-sm outline-none text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
          <button
            type="button"
            onClick={toggleTheme}
            className="px-2.5 py-1 rounded-full text-xs glass-panel-subtle flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            {appearance.theme === 'light' ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
            {appearance.theme === 'light' ? 'Dark' : 'Light'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2 space-y-1">
          {results.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--text-muted)]">
              No matching workspace items found.
            </div>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.action}
                className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left hover:bg-[var(--accent-soft)] transition group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-7 h-7 rounded-lg glass-panel-subtle flex items-center justify-center text-[var(--text-secondary)]">
                    {groupIcon(item.group)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[var(--text-primary)] truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] truncate">
                      {item.group} · {item.subtitle}
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] opacity-0 group-hover:opacity-100 transition" />
              </button>
            ))
          )}
        </div>
        <div className="px-4 py-2 border-t border-[var(--glass-border)] flex items-center justify-between text-[11px] text-[var(--text-muted)]">
          <span>Tip: Press Esc to close</span>
          <span className="font-mono">⌘K / Ctrl+K</span>
        </div>
      </div>
    </div>
  );
};