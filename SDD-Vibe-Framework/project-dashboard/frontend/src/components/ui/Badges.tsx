import React from 'react';
import { Priority, SpecStatus, TokenTier } from '../../types';

export const TierBadge: React.FC<{ tier: TokenTier }> = ({ tier }) => {
  const styles: Record<TokenTier, string> = {
    lean: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    standard: 'bg-lime-400/15 text-lime-300 border-lime-400/30',
    full: 'bg-purple-500/15 text-purple-300 border-purple-400/30',
  };
  const labels: Record<TokenTier, string> = {
    lean: 'Lean-Burn',
    standard: 'Standard',
    full: 'Full-Potential',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${styles[tier]}`}>
      {labels[tier]}
    </span>
  );
};

export const SpecBadge: React.FC<{ status: SpecStatus }> = ({ status }) => {
  const styles: Record<SpecStatus, string> = {
    PROTOTYPE: 'bg-zinc-500/20 text-zinc-300 border-zinc-500/30',
    DRAFT: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    IN_REVIEW: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
    APPROVED: 'bg-lime-400/15 text-lime-300 border-lime-400/30',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-mono font-medium border ${styles[status]}`}>
      {status}
    </span>
  );
};

export const PriorityBadge: React.FC<{ priority: Priority }> = ({ priority }) => {
  const styles: Record<Priority, string> = {
    low: 'bg-zinc-500/15 text-zinc-300',
    medium: 'bg-sky-500/15 text-sky-300',
    high: 'bg-amber-500/15 text-amber-300',
    critical: 'bg-rose-500/20 text-rose-300',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium capitalize ${styles[priority]}`}>
      {priority}
    </span>
  );
};

export function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}
