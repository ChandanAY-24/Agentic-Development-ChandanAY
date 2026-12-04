import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { DbAdapter } from '../db/adapter.js';

export interface HistoryCommitEntry {
  hash: string;
  shortHash: string;
  author: string;
  date: string;
  subject: string;
}

export interface ProjectHistoryResult {
  commits: HistoryCommitEntry[];
  contributors: Array<{ name: string; commits: number }>;
  changelogMatches: string[];
  decisionMatches: string[];
  dbUpdates: Array<{ summary: string; updateType: string; commitRef?: string; createdAt: string }>;
  meetingNotes: Array<{ title: string; scheduledAt: string; actionItems: string[] }>;
}

function runGitReadOnly(projectRoot: string, args: string[]): string {
  try {
    return execFileSync('git', args, {
      cwd: projectRoot,
      encoding: 'utf8',
      timeout: 4000,
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return '';
  }
}

export function queryGitHistory(
  projectRoot: string,
  options?: { grep?: string; pickaxe?: string; filePath?: string; limit?: number }
): HistoryCommitEntry[] {
  const limit = Math.min(50, Math.max(5, options?.limit ?? 20));
  const sep = '\x1f';
  const args = ['log', `-n`, String(limit), `--pretty=format:%H${sep}%h${sep}%an${sep}%ad${sep}%s`, '--date=short'];

  if (options?.grep) {
    args.push('--regexp-ignore-case', `--grep=${options.grep}`);
  }
  if (options?.pickaxe) {
    args.push('-S', options.pickaxe);
  }
  if (options?.filePath) {
    args.push('--', options.filePath);
  }

  const raw = runGitReadOnly(projectRoot, args);
  if (!raw) return [];
  return raw
    .split(/\r?\n/)
    .map((line) => line.split(sep))
    .filter((parts) => parts.length >= 5)
    .map(([hash, shortHash, author, date, ...rest]) => ({
      hash,
      shortHash,
      author,
      date,
      subject: rest.join(sep),
    }));
}

export function queryGitContributors(projectRoot: string, limit = 8): Array<{ name: string; commits: number }> {
  const raw = runGitReadOnly(projectRoot, ['shortlog', '-sn', 'HEAD']);
  if (!raw) return [];
  return raw
    .split(/\r?\n/)
    .slice(0, limit)
    .map((line) => {
      const m = line.trim().match(/^(\d+)\s+(.+)$/);
      return m ? { commits: Number(m[1]), name: m[2].trim() } : null;
    })
    .filter((x): x is { name: string; commits: number } => Boolean(x));
}

function searchMarkdownLines(filePath: string, terms: string[], maxLines = 8): string[] {
  if (!fs.existsSync(filePath)) return [];
  try {
    const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
    const lowerTerms = terms.map((t) => t.toLowerCase()).filter((t) => t.length >= 3);
    const matched =
      lowerTerms.length === 0
        ? lines.filter((l) => /^#|^[-*]\s|^\|/.test(l.trim()))
        : lines.filter((l) => lowerTerms.some((t) => l.toLowerCase().includes(t)));
    return matched.slice(0, maxLines).map((l) => l.trim());
  } catch {
    return [];
  }
}

export async function queryProjectHistory(
  db: DbAdapter,
  projectRoot: string,
  terms: string[],
  options?: { filePath?: string; limit?: number }
): Promise<ProjectHistoryResult> {
  const primaryTerm = terms[0];
  let commits = queryGitHistory(projectRoot, {
    grep: primaryTerm,
    filePath: options?.filePath,
    limit: options?.limit ?? 15,
  });

  if (commits.length === 0 && primaryTerm) {
    commits = queryGitHistory(projectRoot, { pickaxe: primaryTerm, limit: 15 });
  }
  if (commits.length === 0) {
    commits = queryGitHistory(projectRoot, { limit: options?.limit ?? 12 });
  }

  const contributors = queryGitContributors(projectRoot);
  const changelogMatches = searchMarkdownLines(path.join(projectRoot, 'CHANGELOG.md'), terms, 8);
  const decisionMatches = searchMarkdownLines(path.join(projectRoot, 'docs', 'decision-log.md'), terms, 8);

  const dbUpdatesRows = await db.query<Record<string, unknown>>(
    'SELECT summary, update_type, commit_ref, created_at FROM project_updates ORDER BY created_at DESC LIMIT 12'
  );
  const dbUpdates = dbUpdatesRows.map((u) => ({
    summary: String(u.summary ?? ''),
    updateType: String(u.update_type ?? 'commit'),
    commitRef: u.commit_ref ? String(u.commit_ref) : undefined,
    createdAt: String(u.created_at ?? ''),
  }));

  const meetingRows = await db.query<Record<string, unknown>>(
    'SELECT title, scheduled_at, action_items FROM meetings ORDER BY scheduled_at DESC LIMIT 8'
  );
  const meetingNotes = meetingRows.map((m) => {
    let actionItems: string[] = [];
    try {
      actionItems = JSON.parse(String(m.action_items ?? '[]')) as string[];
    } catch {
      actionItems = [];
    }
    return {
      title: String(m.title ?? ''),
      scheduledAt: String(m.scheduled_at ?? ''),
      actionItems,
    };
  });

  return {
    commits,
    contributors,
    changelogMatches,
    decisionMatches,
    dbUpdates,
    meetingNotes,
  };
}
