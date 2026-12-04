import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export interface ChatCitation {
  path: string;
  lineRange?: string;
  label: string;
  verified: boolean;
  targetType?: 'file' | 'commit' | 'route' | 'external';
  href?: string;
}

function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function buildFileHref(relPath: string, lineRange?: string): string {
  const line = lineRange ? lineRange.replace(/^L/i, '').split('-')[0] : '';
  const params = new URLSearchParams({ path: relPath });
  if (line) params.set('line', line);
  return `/api/v1/workspace/file?${params.toString()}`;
}

export function buildCommitHref(hash: string, remoteOriginUrl?: string): string | undefined {
  if (!remoteOriginUrl) return undefined;
  const cleanOrigin = remoteOriginUrl.replace(/\/+$/, '');
  if (cleanOrigin.includes('github.com') || cleanOrigin.includes('gitlab.com')) {
    return `${cleanOrigin}/commit/${hash}`;
  }
  if (cleanOrigin.includes('bitbucket.org')) {
    return `${cleanOrigin}/commits/${hash}`;
  }
  return undefined;
}

function verifyCommitHash(projectRoot: string, hash: string): boolean {
  try {
    execFileSync('git', ['rev-parse', '--verify', `${hash}^{commit}`], {
      cwd: projectRoot,
      encoding: 'utf8',
      timeout: 2500,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return true;
  } catch {
    return false;
  }
}

function verifyWorkspaceFile(projectRoot: string, relPath: string): boolean {
  const resolvedRoot = path.resolve(projectRoot);
  const candidate = path.resolve(resolvedRoot, relPath);
  if (!candidate.startsWith(resolvedRoot)) return false;
  return fs.existsSync(candidate);
}

export function verifyAndExtractCitations(
  projectRoot: string,
  text: string,
  options?: { remoteOriginUrl?: string }
): { content: string; citations: ChatCitation[] } {
  const citations: ChatCitation[] = [];
  const seenKeys = new Set<string>();
  let updated = text;

  // 1. Validate [VERIFIED: path#L10-L20] tags
  const verifiedTagRe = /\[VERIFIED:\s*([^\]]+)\]/gi;
  updated = updated.replace(verifiedTagRe, (_full, innerRaw: string) => {
    const inner = innerRaw.trim();
    const [rawPath, rawLine] = inner.split('#');
    const cleanPath = rawPath.trim().replace(/\\/g, '/');
    const lineRange = rawLine?.trim();

    if (/^[0-9a-f]{7,40}$/i.test(cleanPath)) {
      const ok = verifyCommitHash(projectRoot, cleanPath);
      const key = `commit:${cleanPath}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        citations.push({
          path: cleanPath,
          label: `commit ${cleanPath.slice(0, 7)}`,
          verified: ok,
          targetType: 'commit',
          href: ok ? buildCommitHref(cleanPath, options?.remoteOriginUrl) : undefined,
        });
      }
      return ok ? `[VERIFIED: ${cleanPath}]` : `[UNVERIFIED — COMMIT NOT FOUND: ${cleanPath}]`;
    }

    const exists = verifyWorkspaceFile(projectRoot, cleanPath);
    const key = `file:${cleanPath}:${lineRange ?? ''}`;
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      citations.push({
        path: cleanPath,
        lineRange,
        label: lineRange ? `${cleanPath}#${lineRange}` : cleanPath,
        verified: exists,
        targetType: 'file',
        href: exists ? buildFileHref(cleanPath, lineRange) : undefined,
      });
    }
    return exists
      ? `[VERIFIED: ${cleanPath}${lineRange ? `#${lineRange}` : ''}]`
      : `[UNVERIFIED — NOT FOUND IN WORKSPACE: ${cleanPath}]`;
  });

  // 2. Sanitize Markdown links [label](href)
  const mdLinkRe = /\[([^\]]+)\]\(([^)]+)\)/g;
  updated = updated.replace(mdLinkRe, (_full, label: string, rawHref: string) => {
    const href = rawHref.trim();
    if (href.startsWith('/')) {
      const key = `route:${href}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        citations.push({
          path: href,
          label,
          verified: true,
          targetType: href.startsWith('/api/v1/workspace/file') ? 'file' : 'route',
          href,
        });
      }
      return `[${label}](${href})`;
    }
    if (isSafeHttpUrl(href) || href.startsWith('vscode://file/')) {
      const key = `ext:${href}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        citations.push({
          path: href,
          label,
          verified: true,
          targetType: 'external',
          href,
        });
      }
      return `[${label}](${href})`;
    }
    return `${label} [BLOCKED UNSAFE LINK]`;
  });

  return { content: updated, citations };
}
