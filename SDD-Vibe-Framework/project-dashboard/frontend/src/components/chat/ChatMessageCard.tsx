import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileCode2,
  GitCommit,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react';
import { ChatCitation, ChatMessage, Member } from '../../types';

interface ChatMessageCardProps {
  msg: ChatMessage;
  isSelf: boolean;
  sender?: Member;
  expanded?: boolean;
  playingVoiceId: string | null;
  onToggleVoice: (id: string) => void;
  onOpenFilePreview: (href: string, label: string) => void;
  onConfirmIntent: (messageId: string, optionId: string) => void;
}

function renderSafeMarkdownParts(
  text: string,
  onNavigateRoute: (route: string) => void,
  onOpenFilePreview: (href: string, label: string) => void
): React.ReactNode[] {
  const tokenRe = /(\[[^\]]+\]\([^)]+\)|`[^`]+`|\*\*[^*]+\*\*)/g;
  const parts = text.split(tokenRe);

  return parts.map((part, idx) => {
    if (!part) return null;

    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const label = linkMatch[1];
      const href = linkMatch[2].trim();

      if (href.startsWith('/api/v1/workspace/file')) {
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onOpenFilePreview(href, label)}
            className="inline-flex items-center gap-0.5 text-[var(--accent-strong)] underline decoration-dotted hover:opacity-80 font-medium mx-0.5"
          >
            <FileCode2 className="w-2.5 h-2.5 inline shrink-0" />
            <span>{label}</span>
          </button>
        );
      }

      if (href.startsWith('/')) {
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onNavigateRoute(href)}
            className="inline text-[var(--accent-strong)] underline hover:opacity-80 font-medium"
          >
            {label}
          </button>
        );
      }

      if (/^(https?:\/\/|vscode:\/\/file\/)/i.test(href)) {
        return (
          <a
            key={idx}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 text-[var(--accent-strong)] underline hover:opacity-80 font-medium"
          >
            <span>{label}</span>
            <ExternalLink className="w-2.5 h-2.5 inline shrink-0" />
          </a>
        );
      }

      return <span key={idx}>{label}</span>;
    }

    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={idx} className="px-1 py-0.5 rounded bg-black/10 dark:bg-white/10 font-mono text-[10px]">
          {part.slice(1, -1)}
        </code>
      );
    }

    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const ChatMessageCard: React.FC<ChatMessageCardProps> = ({
  msg,
  isSelf,
  sender,
  expanded = false,
  playingVoiceId,
  onToggleVoice,
  onOpenFilePreview,
  onConfirmIntent,
}) => {
  const navigate = useNavigate();

  if (msg.kind === 'voice') {
    const playing = playingVoiceId === msg.id;
    return (
      <div className="flex items-center gap-2">
        <div
          className="w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-[10px] font-bold text-zinc-900"
          style={{ backgroundColor: sender?.accentColor ?? '#a3e635' }}
        >
          {sender?.avatarInitials ?? 'TV'}
        </div>
        <div className="flex-1 flex items-center gap-1.5 px-2 py-1.5 rounded-xl glass-panel-subtle">
          <button
            type="button"
            onClick={() => onToggleVoice(msg.id)}
            className="w-5 h-5 rounded-full tandeo-pill-active flex items-center justify-center shrink-0"
          >
            {playing ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5 ml-0.5" />}
          </button>
          <div className="flex-1 flex items-center gap-0.5 h-3">
            {[3, 6, 4, 8, 5, 9, 4, 7, 5, 3, 6, 4].map((h, i) => (
              <span
                key={i}
                className={`flex-1 rounded-full transition-all ${
                  playing ? 'bg-[var(--accent-strong)] animate-pulse' : 'bg-[var(--text-muted)]/40'
                }`}
                style={{ height: `${h * 1.2}px` }}
              />
            ))}
          </div>
          <span className="text-[9px] font-mono text-[var(--text-muted)]">
            0:{String(msg.durationSec ?? 9).padStart(2, '0')}
          </span>
        </div>
      </div>
    );
  }

  const citations: ChatCitation[] = Array.isArray(msg.citations) ? msg.citations : [];

  return (
    <div className={`flex items-end gap-1.5 ${isSelf ? 'justify-end' : 'justify-start'}`}>
      {!isSelf && (
        <div
          className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center text-[9px] font-bold text-zinc-900"
          style={{ backgroundColor: sender?.accentColor ?? '#f5c6a5' }}
          title={sender?.name ?? 'Agent'}
        >
          {sender?.avatarInitials ?? 'AI'}
        </div>
      )}

      <div
        className={`px-2.5 py-2 rounded-xl leading-snug space-y-1.5 ${
          expanded ? 'text-xs max-w-[82%]' : 'text-[11px] max-w-[88%]'
        } ${isSelf ? 'tandeo-warm-card font-medium' : 'glass-panel-subtle text-[var(--text-primary)]'}`}
      >
        {/* Agent metadata header */}
        {!isSelf && (msg.targetAgent || msg.mode) && (
          <div className="flex items-center gap-1.5 text-[9px] text-[var(--text-muted)]">
            {msg.targetAgent && <span className="font-mono font-semibold">@{msg.targetAgent}</span>}
            {msg.mode && (
              <span className="px-1.5 py-0.2 rounded-full bg-black/5 dark:bg-white/10 uppercase tracking-wide">
                {msg.mode}
              </span>
            )}
            {typeof msg.tokensUsed === 'number' && msg.tokensUsed > 0 && (
              <span className="font-mono">{msg.tokensUsed.toLocaleString()} tok</span>
            )}
          </div>
        )}

        {/* Message body with safe Markdown hyperlinks */}
        <div className="whitespace-pre-wrap break-words">
          {renderSafeMarkdownParts(msg.content, (r) => navigate(r), onOpenFilePreview)}
        </div>

        {/* Interactive Intent & Ambiguity Gate Card */}
        {msg.kind === 'intent_gate' && msg.intentGate && (
          <div className="pt-1.5 mt-1 border-t border-[var(--glass-border)] space-y-1.5">
            <div className="flex items-center gap-1 text-[10px] font-semibold text-[var(--accent-strong)]">
              <Sparkles className="w-3 h-3" />
              <span>Intent Gate · {msg.intentGate.dimension}</span>
            </div>
            <div className="space-y-1">
              {msg.intentGate.options.map((opt) => {
                const isSelected = msg.intentGate?.selectedOptionId === opt.id;
                const isConfirmed = msg.intentGate?.status === 'confirmed';
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isConfirmed}
                    onClick={() => onConfirmIntent(msg.id, opt.id)}
                    className={`w-full text-left px-2 py-1.5 rounded-lg border text-[10px] transition ${
                      isSelected
                        ? 'tandeo-pill-active border-transparent font-semibold'
                        : 'border-[var(--glass-border)] hover:border-[var(--glass-border-hover)] bg-black/5 dark:bg-white/5 disabled:opacity-50'
                    }`}
                  >
                    <div className="font-medium">{opt.label}</div>
                    {opt.description && <div className="text-[9px] opacity-80">{opt.description}</div>}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Verified Citation Chips */}
        {citations.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-1">
            {citations.slice(0, expanded ? 8 : 3).map((cit, i) => {
              const Icon = cit.verified
                ? cit.targetType === 'commit'
                  ? GitCommit
                  : CheckCircle2
                : AlertTriangle;
              const chipClass = cit.verified
                ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/30'
                : 'text-amber-700 dark:text-amber-300 bg-amber-500/10 border-amber-500/30';

              if (cit.href && cit.targetType === 'file') {
                return (
                  <button
                    key={`${cit.path}-${i}`}
                    type="button"
                    onClick={() => onOpenFilePreview(cit.href!, cit.label)}
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[9px] font-mono hover:opacity-80 ${chipClass}`}
                  >
                    <Icon className="w-2.5 h-2.5 shrink-0" />
                    <span className="truncate max-w-[140px]">{cit.label}</span>
                  </button>
                );
              }
              if (cit.href && cit.targetType === 'route') {
                return (
                  <button
                    key={`${cit.path}-${i}`}
                    type="button"
                    onClick={() => navigate(cit.href!)}
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[9px] font-mono hover:opacity-80 ${chipClass}`}
                  >
                    <Icon className="w-2.5 h-2.5 shrink-0" />
                    <span className="truncate max-w-[140px]">{cit.label}</span>
                  </button>
                );
              }
              if (cit.href) {
                return (
                  <a
                    key={`${cit.path}-${i}`}
                    href={cit.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[9px] font-mono hover:opacity-80 ${chipClass}`}
                  >
                    <Icon className="w-2.5 h-2.5 shrink-0" />
                    <span className="truncate max-w-[140px]">{cit.label}</span>
                  </a>
                );
              }
              return (
                <span
                  key={`${cit.path}-${i}`}
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[9px] font-mono ${chipClass}`}
                >
                  <Icon className="w-2.5 h-2.5 shrink-0" />
                  <span className="truncate max-w-[140px]">{cit.label}</span>
                </span>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
