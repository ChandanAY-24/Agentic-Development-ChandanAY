import React, { useState } from 'react';
import { ArrowRight, Lock, Sparkles } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAppearance } from '../context/AppearanceContext';

export const SignInPage: React.FC = () => {
  const { snapshot, authRequired, signIn } = useWorkspace();
  const { appearance, toggleTheme } = useAppearance();
  const [email, setEmail] = useState(snapshot.settings.email || 'dev@local.workspace');
  const [password, setPassword] = useState('••••••••••••');
  const [apiToken, setApiToken] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    signIn(email, apiToken || undefined);
  };

  const parts = (snapshot.settings.workspaceRoot || '').replace(/\\/g, '/').split('/').filter(Boolean);
  const codebaseName = parts[parts.length - 1] || 'Agentic-Development-Framework';
  const words = codebaseName.split(/[-_\s]+/).filter(Boolean);
  const codebaseInitials = words.length >= 2 ? (words[0][0] + words[1][0]).toUpperCase() : codebaseName.slice(0, 2).toUpperCase();

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md glass-panel p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl tandeo-pill-active flex items-center justify-center font-extrabold text-sm shadow-md">
              {codebaseInitials}
            </div>
            <div>
              <div className="font-heading text-lg font-bold text-[var(--text-primary)]">{codebaseName}</div>
              <div className="text-xs text-[var(--text-muted)]">Studio Workspace &amp; Telemetry</div>
            </div>
          </div>
          {authRequired && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Dashboard API Token</label>
              <input
                type="password"
                required
                value={apiToken}
                onChange={(e) => setApiToken(e.target.value)}
                placeholder="Enter DASHBOARD_API_TOKEN..."
                className="w-full px-3.5 py-2.5 rounded-xl glass-panel-subtle text-sm font-mono text-[var(--text-primary)] outline-none focus:border-[var(--accent-strong)]"
              />
            </div>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            className="px-3 py-1.5 rounded-full text-xs glass-panel-subtle text-[var(--text-secondary)]"
          >
            {appearance.theme === 'light' ? 'Dark' : 'Light'}
          </button>
        </div>

        <div>
          <h1 className="font-heading text-2xl font-bold text-[var(--text-primary)]">
            Welcome back, {snapshot.settings.developerName.split(' ')[0]}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Sign in to continue to your frosted-glass studio workspace.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-secondary)]">Workspace Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl glass-panel-subtle text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-strong)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-secondary)]">Passcode</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl glass-panel-subtle text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-strong)]"
              />
            </div>
          </div>

          {authRequired && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Dashboard API Token</label>
              <input
                type="password"
                required
                value={apiToken}
                onChange={(e) => setApiToken(e.target.value)}
                placeholder="Enter DASHBOARD_API_TOKEN..."
                className="w-full px-3.5 py-2.5 rounded-xl glass-panel-subtle text-sm font-mono text-[var(--text-primary)] outline-none focus:border-[var(--accent-strong)]"
              />
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3 rounded-xl lime-glow-btn font-semibold text-sm flex items-center justify-center gap-2 transition"
          >
            <span>Enter Studio Workspace</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-4 border-t border-[var(--glass-border)] flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent-strong)]" />
            Local-first SQLite / Postgres
          </span>
          <span>Universal Agentic-Development Live Sync</span>
        </div>
      </div>
    </div>
  );
};