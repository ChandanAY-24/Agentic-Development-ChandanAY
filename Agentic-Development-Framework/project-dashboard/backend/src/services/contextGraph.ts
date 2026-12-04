import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { scanWorkspace, WorkspaceScanResult } from './workspaceScanner.js';

export interface CodeSearchMatch {
  path: string;
  line: number;
  snippet: string;
}

export interface ProjectContextBundle {
  projectRoot: string;
  scan: WorkspaceScanResult;
  isSddVibe: boolean;
  remoteOriginUrl?: string;
  readmeExcerpt: string;
  memoryExcerpt: string;
  specExcerpt: string;
  changelogExcerpt: string;
  recentErrorsTail: string[];
  codeMatches: CodeSearchMatch[];
}

const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  '.next',
  '.venv',
  'venv',
  '__pycache__',
  'coverage',
  '.turbo',
]);

const TEXT_EXTS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.py',
  '.md',
  '.json',
  '.sql',
  '.yaml',
  '.yml',
  '.css',
  '.html',
  '.go',
  '.rs',
  '.java',
  '.txt',
]);

function readSafeSlice(filePath: string, maxChars = 2200): string {
  if (!fs.existsSync(filePath)) return '';
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    return raw.length > maxChars ? `${raw.slice(0, maxChars)}\n... [truncated]` : raw;
  } catch {
    return '';
  }
}

export function getRemoteOriginUrl(projectRoot: string): string | undefined {
  try {
    const raw = execFileSync('git', ['remote', 'get-url', 'origin'], {
      cwd: projectRoot,
      encoding: 'utf8',
      timeout: 3000,
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (!raw) return undefined;
    // Normalize SSH git@github.com:owner/repo.git -> https://github.com/owner/repo
    const sshMatch = raw.match(/^git@([^:]+):(.+?)(?:\.git)?$/);
    if (sshMatch) {
      return `https://${sshMatch[1]}/${sshMatch[2]}`;
    }
    return raw.replace(/\.git$/, '');
  } catch {
    return undefined;
  }
}

export function searchWorkspaceCode(
  projectRoot: string,
  terms: string[],
  maxMatches = 12
): CodeSearchMatch[] {
  const cleanTerms = terms
    .map((t) => t.trim().toLowerCase())
    .filter((t) => t.length >= 3);
  if (cleanTerms.length === 0 || !fs.existsSync(projectRoot)) return [];

  const matches: CodeSearchMatch[] = [];
  const queue: string[] = [projectRoot];
  let filesScanned = 0;

  while (queue.length > 0 && matches.length < maxMatches && filesScanned < 350) {
    const current = queue.shift()!;
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const entry of entries) {
      if (matches.length >= maxMatches || filesScanned >= 350) break;
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) {
          queue.push(path.join(current, entry.name));
        }
        continue;
      }
      if (!entry.isFile()) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (!TEXT_EXTS.has(ext)) continue;

      const fullPath = path.join(current, entry.name);
      filesScanned += 1;
      try {
        const stat = fs.statSync(fullPath);
        if (stat.size > 256 * 1024) continue;
        const lines = fs.readFileSync(fullPath, 'utf8').split(/\r?\n/);
        const relPath = path.relative(projectRoot, fullPath).replace(/\\/g, '/');
        for (let i = 0; i < lines.length; i += 1) {
          const lower = lines[i].toLowerCase();
          if (cleanTerms.some((term) => lower.includes(term))) {
            matches.push({
              path: relPath,
              line: i + 1,
              snippet: lines[i].trim().slice(0, 160),
            });
            if (matches.length >= maxMatches) break;
          }
        }
      } catch {
        // ignore unreadable files
      }
    }
  }

  return matches;
}

export function extractQueryKeywords(query: string): string[] {
  const stopWords = new Set([
    'what', 'when', 'where', 'which', 'who', 'why', 'how', 'the', 'and', 'for',
    'with', 'that', 'this', 'from', 'about', 'have', 'has', 'are', 'was', 'were',
    'can', 'you', 'show', 'tell', 'list', 'find', 'project', 'history', 'last',
  ]);
  return query
    .replace(/[`'"?!.,()[\]{}]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 3 && !stopWords.has(w.toLowerCase()))
    .slice(0, 6);
}

export function buildProjectContextBundle(
  projectRoot: string,
  query = '',
  options?: { includeLogs?: boolean; maxContextChars?: number }
): ProjectContextBundle {
  const resolvedRoot = path.resolve(projectRoot);
  const scan = scanWorkspace(resolvedRoot);
  const isSddVibe =
    fs.existsSync(path.join(resolvedRoot, 'docs', 'spec.md')) ||
    fs.existsSync(path.join(resolvedRoot, '.agents'));

  const budget = Math.max(1200, options?.maxContextChars ?? 8000);
  const sliceLimit = Math.floor(budget / 4);

  const readmeExcerpt = readSafeSlice(path.join(resolvedRoot, 'README.md'), sliceLimit);
  const memoryExcerpt = readSafeSlice(path.join(resolvedRoot, 'docs', 'memory.md'), sliceLimit);
  const specExcerpt = readSafeSlice(path.join(resolvedRoot, 'docs', 'spec.md'), sliceLimit);
  const changelogExcerpt = readSafeSlice(path.join(resolvedRoot, 'CHANGELOG.md'), sliceLimit);

  const recentErrorsTail =
    options?.includeLogs !== false
      ? (scan.logs.find((l) => l.file === 'error.log')?.tailLines ?? []).slice(-10)
      : [];

  const keywords = extractQueryKeywords(query);
  const codeMatches = keywords.length > 0 ? searchWorkspaceCode(resolvedRoot, keywords, 10) : [];

  return {
    projectRoot: resolvedRoot,
    scan,
    isSddVibe,
    remoteOriginUrl: getRemoteOriginUrl(resolvedRoot),
    readmeExcerpt,
    memoryExcerpt,
    specExcerpt,
    changelogExcerpt,
    recentErrorsTail,
    codeMatches,
  };
}
