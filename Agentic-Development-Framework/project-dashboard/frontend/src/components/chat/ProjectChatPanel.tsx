import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  EyeOff,
  FileCode2,
  FolderGit2,
  Maximize2,
  MessageSquare,
  Minimize2,
  Send,
  X,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { api } from '../../services/api';
import { ChatContextSummary, ChatEnginePreference } from '../../types';
import { ChatMessageCard } from './ChatMessageCard';

const SLASH_SUGGESTIONS = [
  { cmd: '/status', desc: 'Branch, specs & task summary' },
  { cmd: '/history', desc: 'Git commit & project history' },
  { cmd: '/search ', desc: 'Search code & symbols' },
  { cmd: '/specs', desc: 'List feature specs' },
  { cmd: '/tasks', desc: 'Open tasks summary' },
  { cmd: '/git', desc: 'Modified files on branch' },
  { cmd: '/errors', desc: 'Tail of logs/error.log' },
  { cmd: '/inbox', desc: 'Pending agent inbox items' },
  { cmd: '/develop ', desc: 'Queue feature/task with Intent Gate' },
];

const AGENT_SUGGESTIONS = [
  { tag: '@architect', desc: 'Architecture & plan specialist' },
  { tag: '@tdd', desc: 'Red-Green-Refactor TDD engineer' },
  { tag: '@security', desc: 'Security & OWASP auditor' },
  { tag: '@reviewer', desc: 'Pre-commit diff reviewer' },
  { tag: '@debugger', desc: 'Runtime & error log analyst' },
  { tag: '@team-1', desc: 'Ecosystem team specialist (1-14)' },
];

interface ProjectChatPanelProps {
  visible: boolean;
  onHide: () => void;
  expanded: boolean;
  onToggleExpand: () => void;
  onlineCount: number;
}

export const ProjectChatPanel: React.FC<ProjectChatPanelProps> = ({
  visible,
  onHide,
  expanded,
  onToggleExpand,
  onlineCount,
}) => {
  const {
    snapshot,
    chatMessages,
    typingMember,
    sendChatMessage,
    confirmChatIntent,
    clearChat,
  } = useWorkspace();

  const [chatInput, setChatInput] = useState('');
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [selectedProjectRoot, setSelectedProjectRoot] = useState<string>('');
  const [includeLogs, setIncludeLogs] = useState(true);
  const [engineOverride, setEngineOverride] = useState<ChatEnginePreference | ''>('');
  const [contextSummary, setContextSummary] = useState<ChatContextSummary | null>(null);
  const [filePreview, setFilePreview] = useState<{
    path: string;
    focusLine: number;
    startLine: number;
    content: string;
  } | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const selfMemberId = useMemo(
    () => snapshot.members.find((m) => m.kind === 'human')?.id ?? snapshot.members[0]?.id ?? 'mem-lead',
    [snapshot.members]
  );

  const universalProjects = useMemo(() => {
    const items: Array<{ label: string; root: string }> = [
      { label: 'Active Workspace', root: snapshot.settings.workspaceRoot },
    ];
    for (const p of snapshot.projects) {
      if (p.repoPath && !items.some((i) => i.root === p.repoPath)) {
        items.push({ label: p.name, root: p.repoPath });
      }
    }
    return items;
  }, [snapshot.projects, snapshot.settings.workspaceRoot]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages.length, expanded]);

  useEffect(() => {
    if (!visible) return;
    void api
      .fetchChatContext(selectedProjectRoot || undefined)
      .then((res) => setContextSummary(res))
      .catch(() => {});
  }, [visible, selectedProjectRoot, snapshot.workspaceContext?.gitDirtyCount]);

  const handleOpenFilePreview = async (href: string, label: string) => {
    try {
      const url = new URL(href, window.location.origin);
      const filePath = url.searchParams.get('path') || label;
      const line = Number(url.searchParams.get('line') || '1') || 1;
      const res = await api.fetchWorkspaceFile(filePath, line, selectedProjectRoot || undefined);
      setFilePreview({
        path: res.path,
        focusLine: res.focusLine,
        startLine: res.startLine,
        content: res.content,
      });
    } catch {
      // ignore preview error
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    void sendChatMessage(chatInput, {
      projectRoot: selectedProjectRoot || undefined,
      engineMode: engineOverride || undefined,
      includeLogs,
    });
    setChatInput('');
  };

  const autocompleteItems = useMemo(() => {
    if (chatInput.startsWith('/') && !chatInput.includes(' ')) {
      return SLASH_SUGGESTIONS.filter((s) => s.cmd.startsWith(chatInput.toLowerCase())).map((s) => ({
        insert: s.cmd,
        label: s.cmd,
        desc: s.desc,
      }));
    }
    if (chatInput.startsWith('@') && !chatInput.includes(' ')) {
      return AGENT_SUGGESTIONS.filter((a) => a.tag.startsWith(chatInput.toLowerCase())).map((a) => ({
        insert: `${a.tag} `,
        label: a.tag,
        desc: a.desc,
      }));
    }
    return [];
  }, [chatInput]);

  if (!visible) return null;

  const panelBody = (
    <div
      className={`flex flex-col ${
        expanded
          ? 'h-full p-4 space-y-3'
          : 'glass-panel-subtle rounded-2xl p-3 space-y-2'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
            <MessageSquare className="w-3.5 h-3.5 text-[var(--accent-strong)]" />
            <span>Project Chat</span>
            <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold tandeo-warm-card">
              {chatMessages.length}
            </span>
          </div>
          <div className="text-[10px] text-[var(--text-muted)] truncate">
            {onlineCount} active · @agent or /help
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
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
          <button
            type="button"
            onClick={onToggleExpand}
            className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10"
            title={expanded ? 'Collapse to sidebar' : 'Expand Studio Chat'}
            aria-label={expanded ? 'Collapse to sidebar' : 'Expand Studio Chat'}
          >
            {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onHide}
            className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10"
            title="Hide Project Chat"
            aria-label="Hide Project Chat"
          >
            <EyeOff className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Universal Project & Context Pill Bar */}
      <div className="flex flex-wrap items-center gap-1 text-[9px]">
        <div className="relative flex items-center">
          <FolderGit2 className="w-2.5 h-2.5 absolute left-1.5 text-[var(--accent-strong)] pointer-events-none" />
          <select
            value={selectedProjectRoot}
            onChange={(e) => setSelectedProjectRoot(e.target.value)}
            aria-label="Universal project scope"
            className="pl-5 pr-4 py-0.5 rounded-full glass-panel-subtle text-[9px] text-[var(--text-primary)] outline-none appearance-none cursor-pointer max-w-[130px] truncate"
          >
            {universalProjects.map((p) => (
              <option key={p.root} value={p.root === snapshot.settings.workspaceRoot ? '' : p.root}>
                {p.label}
              </option>
            ))}
          </select>
          <ChevronDown className="w-2.5 h-2.5 -ml-3.5 pointer-events-none text-[var(--text-muted)]" />
        </div>

        {contextSummary && (
          <>
            <span className="px-1.5 py-0.5 rounded-full bg-black/5 dark:bg-white/10 font-mono text-[var(--text-secondary)]">
              {contextSummary.branch}
            </span>
            {contextSummary.pendingInboxCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full tandeo-warm-card font-semibold">
                {contextSummary.pendingInboxCount} inbox
              </span>
            )}
          </>
        )}

        {expanded && (
          <>
            <select
              value={engineOverride}
              onChange={(e) => setEngineOverride(e.target.value as ChatEnginePreference | '')}
              aria-label="Chat engine mode"
              className="px-2 py-0.5 rounded-full glass-panel-subtle text-[9px] text-[var(--text-primary)] outline-none"
            >
              <option value="">Engine: Auto ({contextSummary?.engineMode ?? 'hybrid'})</option>
              <option value="deterministic">Deterministic (Local)</option>
              <option value="cli">Local CLI (AGENT_CLI_CMD)</option>
              <option value="llm">LLM API</option>
            </select>
            <button
              type="button"
              onClick={() => setIncludeLogs((v) => !v)}
              className={`px-2 py-0.5 rounded-full border text-[9px] ${
                includeLogs ? 'tandeo-pill-active border-transparent' : 'border-[var(--glass-border)] text-[var(--text-muted)]'
              }`}
            >
              Logs: {includeLogs ? 'ON' : 'OFF'}
            </button>
          </>
        )}
      </div>

      {/* Messages */}
      <div className={`space-y-2 overflow-y-auto pr-1 ${expanded ? 'flex-1 min-h-0' : 'max-h-48'}`}>
        {chatMessages.length === 0 && (
          <div className="text-[11px] text-[var(--text-muted)] py-2 space-y-1.5">
            <div>Ask any project/history question or run a command:</div>
            <div className="flex flex-wrap gap-1">
              {['/status', '/history', '/specs', '/tasks', '/git'].map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() =>
                    void sendChatMessage(cmd, {
                      projectRoot: selectedProjectRoot || undefined,
                      engineMode: engineOverride || undefined,
                      includeLogs,
                    })
                  }
                  className="px-2 py-0.5 rounded-full glass-panel-subtle text-[10px] font-mono text-[var(--text-primary)] hover:border-[var(--glass-border-hover)]"
                >
                  {cmd}
                </button>
              ))}
            </div>
          </div>
        )}

        {chatMessages.map((msg) => (
          <ChatMessageCard
            key={msg.id}
            msg={msg}
            isSelf={msg.senderId === selfMemberId}
            sender={snapshot.members.find((m) => m.id === msg.senderId)}
            expanded={expanded}
            playingVoiceId={playingVoiceId}
            onToggleVoice={(id) => setPlayingVoiceId((cur) => (cur === id ? null : id))}
            onOpenFilePreview={(href, label) => void handleOpenFilePreview(href, label)}
            onConfirmIntent={(msgId, optId) =>
              void confirmChatIntent(msgId, optId, selectedProjectRoot || undefined)
            }
          />
        ))}

        {typingMember && (
          <div className="text-[10px] italic text-[var(--text-muted)] px-1">{typingMember}...</div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Autocomplete Popover */}
      {autocompleteItems.length > 0 && (
        <div className="rounded-xl glass-panel p-1.5 space-y-0.5 max-h-32 overflow-y-auto">
          {autocompleteItems.slice(0, 5).map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => setChatInput(item.insert)}
              className="w-full flex items-center justify-between gap-2 px-2 py-1 rounded-lg text-left text-[10px] hover:bg-black/5 dark:hover:bg-white/10"
            >
              <span className="font-mono font-semibold text-[var(--accent-strong)]">{item.label}</span>
              <span className="text-[var(--text-muted)] truncate">{item.desc}</span>
            </button>
          ))}
        </div>
      )}

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="flex items-center gap-1.5 pt-1">
        <input
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          placeholder="Ask history, @architect, or /status..."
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
  );

  return (
    <>
      {!expanded && panelBody}

      {/* Expanded Studio Chat Drawer */}
      {expanded && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs">
          <div className="w-full max-w-2xl h-full glass-panel !rounded-none sm:!rounded-l-3xl border-l border-[var(--glass-border)] shadow-2xl">
            {panelBody}
          </div>
        </div>
      )}

      {/* File Preview Modal */}
      {filePreview && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-2xl glass-panel p-4 space-y-3 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[var(--text-primary)] truncate">
                <FileCode2 className="w-4 h-4 text-[var(--accent-strong)] shrink-0" />
                <span className="truncate">{filePreview.path}</span>
                <span className="text-[10px] text-[var(--text-muted)]">L{filePreview.focusLine}</span>
              </div>
              <button
                type="button"
                onClick={() => setFilePreview(null)}
                className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                aria-label="Close file preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <pre className="flex-1 overflow-auto p-3 rounded-xl bg-black/85 text-zinc-100 text-[11px] font-mono leading-relaxed">
              {filePreview.content.split('\n').map((line, idx) => {
                const lineNum = filePreview.startLine + idx;
                const isFocus = lineNum === filePreview.focusLine;
                return (
                  <div
                    key={lineNum}
                    className={isFocus ? 'bg-lime-400/20 text-lime-200 px-1 -mx-1 rounded' : ''}
                  >
                    <span className="inline-block w-9 select-none text-zinc-500 text-right pr-3">
                      {lineNum}
                    </span>
                    {line}
                  </div>
                );
              })}
            </pre>
          </div>
        </div>
      )}
    </>
  );
};
