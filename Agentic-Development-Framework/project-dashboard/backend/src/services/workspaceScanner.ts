import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DashboardInboxItem, readDashboardInbox } from './agentBridge.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export type SpecStatus = 'PROTOTYPE' | 'DRAFT' | 'IN_REVIEW' | 'APPROVED';
export type TaskStatus = 'backlog' | 'in_progress' | 'review' | 'done';
export type Priority = 'low' | 'medium' | 'high' | 'critical';

export interface WorkspaceFeature {
  id: string;
  title: string;
  version: string;
  status: string;
  approval: string;
  effectiveDate: string;
  filePath: string;
}

export interface WorkspaceCommand {
  command: string;
  fileName: string;
  description: string;
  category: 'workflow' | 'team';
}

export interface WorkspaceDecision {
  id: string;
  date: string;
  decision: string;
  status: string;
  owner: string;
}

export interface WorkspaceDocEntry {
  id: string;
  title: string;
  status: string;
  date: string;
  filePath: string;
}

export interface WorkspaceTrackerSummary {
  errorsOpen: number;
  risksOpen: number;
  recentErrors: Array<{ id: string; summary: string; status: string }>;
  recentRisks: Array<{ id: string; summary: string; status: string }>;
}

export interface WorkspaceLogSummary {
  file: string;
  bytes: number;
  lines: number;
  updatedAt: string;
  tailLines: string[];
}

export interface ScannedCommit {
  hash: string;
  subject: string;
  author: string;
  createdAt: string;
}

export interface ScannedTask {
  id: string;
  title: string;
  status: TaskStatus;
  priority: Priority;
  owner: string;
  featureId?: string;
  branch?: string;
}

export interface WorkspaceScanResult {
  workspaceRoot: string;
  projectName: string;
  description: string;
  techStack: string[];
  gitBranch: string;
  gitDirtyCount: number;
  gitDirtyFiles: string[];
  gitUserName: string;
  gitUserEmail: string;
  recentCommits: ScannedCommit[];
  specStatus: SpecStatus;
  progress: number;
  features: WorkspaceFeature[];
  tasks: ScannedTask[];
  commands: WorkspaceCommand[];
  decisions: WorkspaceDecision[];
  adrs: WorkspaceDocEntry[];
  changeRequests: WorkspaceDocEntry[];
  approvals: WorkspaceDocEntry[];
  trackers: WorkspaceTrackerSummary;
  logs: WorkspaceLogSummary[];
  inbox: DashboardInboxItem[];
  frameworkVersion: string;
  projectTopic: string;
  hasProjectDashboard: boolean;
  skillTriggersAvailable: boolean;
  aeoReady: boolean;
  lastSyncedAt: string;
}

function normalizePosix(p: string): string {
  return p.replace(/\\/g, '/');
}

function safeReadText(filePath: string): string | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    return fs.readFileSync(filePath, 'utf8');
  } catch {
    return null;
  }
}

function safeReadJson<T>(filePath: string): T | null {
  const raw = safeReadText(filePath);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function runGit(cwd: string, args: string[]): string | null {
  try {
    return execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 3000,
    }).trim();
  } catch {
    return null;
  }
}

function isSddWorkspace(dir: string): boolean {
  return (
    fs.existsSync(path.join(dir, 'AGENTS.md')) &&
    fs.existsSync(path.join(dir, 'docs', 'spec.md'))
  );
}

export function resolveWorkspaceRoot(explicitRoot?: string): string {
  if (explicitRoot && explicitRoot.trim()) {
    const resolved = path.resolve(explicitRoot.trim());
    if (fs.existsSync(resolved)) return normalizePosix(resolved);
  }

  const envRoot = process.env.SDD_WORKSPACE_ROOT?.trim();
  if (envRoot && fs.existsSync(envRoot)) {
    return normalizePosix(path.resolve(envRoot));
  }

  const candidates = [process.cwd(), path.resolve(__dirname, '../../..')];
  for (const start of candidates) {
    let cur = path.resolve(start);
    for (let i = 0; i < 6; i++) {
      if (isSddWorkspace(cur)) return normalizePosix(cur);
      const parent = path.dirname(cur);
      if (parent === cur) break;
      cur = parent;
    }
  }

  return normalizePosix(path.resolve(__dirname, '../../..'));
}

function detectTechStack(root: string): string[] {
  const stack = new Set<string>();
  const pkgPaths = [
    path.join(root, 'package.json'),
    path.join(root, 'project-dashboard', 'frontend', 'package.json'),
    path.join(root, 'project-dashboard', 'backend', 'package.json'),
  ];

  for (const pkgPath of pkgPaths) {
    const pkg = safeReadJson<{
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
      scripts?: Record<string, string>;
    }>(pkgPath);
    if (!pkg) continue;
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    if (deps.react) stack.add('React');
    if (deps.typescript) stack.add('TypeScript');
    if (deps.fastify) stack.add('Fastify');
    if (deps.vite) stack.add('Vite');
    if (deps.tailwindcss) stack.add('Tailwind');
    if (deps.pg) stack.add('PostgreSQL');
    if (deps.next) stack.add('Next.js');
    if (deps.express) stack.add('Express');
    const allScripts = Object.values(pkg.scripts ?? {}).join(' ');
    if (allScripts.includes('python')) stack.add('Python');
  }

  if (fs.existsSync(path.join(root, 'scripts', 'check_docs.py'))) stack.add('Python');
  if (fs.existsSync(path.join(root, 'project-dashboard', 'backend', 'data'))) stack.add('SQLite');
  if (fs.existsSync(path.join(root, 'pyproject.toml')) || fs.existsSync(path.join(root, 'requirements.txt'))) {
    stack.add('Python');
  }
  if (fs.existsSync(path.join(root, 'go.mod'))) stack.add('Go');
  if (fs.existsSync(path.join(root, 'Cargo.toml'))) stack.add('Rust');

  if (stack.size === 0) stack.add('Agentic-Development');
  return Array.from(stack).slice(0, 8);
}

function parseFeatures(root: string): WorkspaceFeature[] {
  const features: WorkspaceFeature[] = [];
  const specText = safeReadText(path.join(root, 'docs', 'spec.md'));
  if (specText) {
    const lines = specText.split(/\r?\n/);
    for (const line of lines) {
      if (!line.startsWith('|')) continue;
      const cells = line
        .split('|')
        .slice(1, -1)
        .map((c) => c.trim());
      if (cells.length < 6) continue;
      const id = cells[0];
      if (!/^(FEAT|AGENT)-\d+/i.test(id)) continue;
      const linkMatch = cells[1].match(/\[([^\]]+)\]\(([^)]+)\)/);
      const title = linkMatch ? linkMatch[1] : cells[1];
      const filePath = linkMatch ? `docs/${linkMatch[2].replace(/^\.\//, '')}` : 'docs/spec.md';
      features.push({
        id,
        title,
        version: cells[2] || '0.1.0',
        status: cells[3] || 'DRAFT',
        approval: cells[4] || 'Pending',
        effectiveDate: cells[5] || '—',
        filePath,
      });
    }
  }

  // Also discover any unindexed agent or feature files in docs/agents/ or docs/features/
  for (const folder of ['agents', 'features'] as const) {
    const specsDir = path.join(root, 'docs', folder);
    if (!fs.existsSync(specsDir)) continue;
    const knownPaths = new Set(features.map((f) => normalizePosix(f.filePath)));
    const entries = fs.readdirSync(specsDir, { withFileTypes: true });
    for (const entry of entries) {
      const lower = entry.name.toLowerCase();
      if (lower === 'readme.md' || lower === 'agent-template.md' || lower === 'feature-template.md') continue;
      const candidateFiles: string[] = [];
      if (entry.isDirectory()) {
        if (fs.existsSync(path.join(specsDir, entry.name, 'agent.md'))) {
          candidateFiles.push(`docs/${folder}/${entry.name}/agent.md`);
        } else if (fs.existsSync(path.join(specsDir, entry.name, 'feature.md'))) {
          candidateFiles.push(`docs/${folder}/${entry.name}/feature.md`);
        } else {
          // Nested domain/module folder
          const subEntries = fs.readdirSync(path.join(specsDir, entry.name), { withFileTypes: true });
          for (const sub of subEntries) {
            if (!sub.isDirectory()) continue;
            if (fs.existsSync(path.join(specsDir, entry.name, sub.name, 'agent.md'))) {
              candidateFiles.push(`docs/${folder}/${entry.name}/${sub.name}/agent.md`);
            } else if (fs.existsSync(path.join(specsDir, entry.name, sub.name, 'feature.md'))) {
              candidateFiles.push(`docs/${folder}/${entry.name}/${sub.name}/feature.md`);
            }
          }
        }
      } else if (entry.name.endsWith('.md')) {
        candidateFiles.push(`docs/${folder}/${entry.name}`);
      }
      for (const relPath of candidateFiles) {
        if (knownPaths.has(relPath)) continue;
        const full = path.join(root, relPath);
        const content = safeReadText(full) ?? '';
        const heading = content.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? path.basename(relPath, '.md');
        const statusMatch = content.match(/Status\s*\|\s*([^|\n]+)/i)?.[1]?.trim()
          ?? content.match(/Status:\s*\*?\*?([A-Z _-]+)\*?\*?/i)?.[1]?.trim()
          ?? 'DRAFT';
        features.push({
          id: heading.match(/^(AGENT|FEAT)-\d+/i)?.[0]?.toUpperCase() ?? entry.name.toUpperCase().slice(0, 12),
          title: heading,
          version: '0.1.0',
          status: statusMatch,
          approval: 'Pending',
          effectiveDate: '—',
          filePath: relPath,
        });
      }
    }
  }

  return features;
}

function mapTaskStatus(raw: string): TaskStatus {
  const upper = raw.toUpperCase();
  if (upper.includes('DONE')) return 'done';
  if (upper.includes('REVIEW')) return 'review';
  if (upper.includes('PROGRESS') || upper.includes('BLOCKED')) return 'in_progress';
  return 'backlog';
}

function mapTaskPriority(raw: string): Priority {
  const upper = raw.toUpperCase();
  if (upper.includes('P0') || upper.includes('CRITICAL')) return 'critical';
  if (upper.includes('P1') || upper.includes('HIGH')) return 'high';
  if (upper.includes('P3') || upper.includes('LOW')) return 'low';
  return 'medium';
}

function parseTasks(root: string): ScannedTask[] {
  const text = safeReadText(path.join(root, 'docs', 'task.md'));
  if (!text) return [];
  // Strip fenced template blocks so we don't parse the instantiation template placeholder
  const stripped = text.replace(/```[\s\S]*?```/g, '');
  const tasks: ScannedTask[] = [];
  const lines = stripped.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^###\s+(TASK-\d+)\s*:\s*(.+)$/);
    if (!m) continue;
    const id = m[1];
    let rest = m[2].trim();
    const tags = Array.from(rest.matchAll(/\[([^\]]+)\]/g)).map((t) => t[1]);
    rest = rest.replace(/\[[^\]]+\]/g, '').trim();
    if (!rest || rest.includes('[Short title]')) continue;

    const status = mapTaskStatus(tags[0] ?? 'BACKLOG');
    const priority = mapTaskPriority(tags[1] ?? 'P2');
    let owner = 'Developer';
    let featureId: string | undefined;
    let branch: string | undefined;

    for (let j = i + 1; j < Math.min(lines.length, i + 15); j++) {
      if (lines[j].startsWith('### ')) break;
      const ownerMatch = lines[j].match(/^\|\s*Owner\s*\|\s*([^|]+)\|/i);
      if (ownerMatch) owner = ownerMatch[1].trim();
      const featMatch = lines[j].match(/^\|\s*Feature\s*\|\s*([^|]+)\|/i);
      if (featMatch) featureId = featMatch[1].trim();
      const branchMatch = lines[j].match(/^\|\s*Branch\s*\|\s*([^|]+)\|/i);
      if (branchMatch) branch = branchMatch[1].trim();
    }

    tasks.push({ id, title: rest, status, priority, owner, featureId, branch });
  }
  return tasks;
}

function parseCommands(root: string): WorkspaceCommand[] {
  const dir = path.join(root, '.agents', 'commands');
  if (!fs.existsSync(dir)) return [];
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('-ca-agent.md'))
    .sort();
  return files.map((fileName) => {
    const raw = safeReadText(path.join(dir, fileName)) ?? '';
    const descMatch =
      raw.match(/^description:\s*(.+)$/m)?.[1]?.trim() ??
      raw
        .split(/\r?\n/)
        .find((l) => l.trim() && !l.startsWith('#') && !l.startsWith('---'))
        ?.trim() ??
      'Agentic-Development workflow command';
    const category: 'workflow' | 'team' = /^team-\d+-ca-agent\.md$/i.test(fileName) ? 'team' : 'workflow';
    return {
      command: `/${fileName.replace(/\.md$/, '')}`,
      fileName,
      description: descMatch.replace(/^["']|["']$/g, '').slice(0, 120),
      category,
    };
  });
}

function parseDecisions(root: string): WorkspaceDecision[] {
  const text = safeReadText(path.join(root, 'docs', 'decision-log.md'));
  if (!text) return [];
  const stripped = text.replace(/```[\s\S]*?```/g, '');
  const decisions: WorkspaceDecision[] = [];
  for (const line of stripped.split(/\r?\n/)) {
    if (!line.startsWith('|')) continue;
    const cells = line
      .split('|')
      .slice(1, -1)
      .map((c) => c.trim());
    if (cells.length < 7 || !/^DEC-\d+/i.test(cells[0])) continue;
    decisions.push({
      id: cells[0],
      date: cells[1],
      decision: cells[2],
      owner: cells[4],
      status: cells[6],
    });
  }
  return decisions;
}

function parseGovernanceDocsDir(root: string, relDir: string, defaultStatus: string): WorkspaceDocEntry[] {
  const dir = path.join(root, relDir);
  if (!fs.existsSync(dir)) return [];
  const entries: WorkspaceDocEntry[] = [];
  for (const name of fs.readdirSync(dir).sort()) {
    if (!name.endsWith('.md')) continue;
    const upper = name.toUpperCase();
    if (upper === 'README.MD' || upper.includes('TEMPLATE')) continue;
    const relPath = normalizePosix(path.join(relDir, name));
    const content = safeReadText(path.join(root, relPath)) ?? '';
    const heading = content.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? name.replace(/\.md$/, '');
    const idMatch = name.match(/^((?:ADR|CR|CHANGE-REQUEST|APR)-[A-Z0-9-]+)/i)?.[1] ?? name.replace(/\.md$/, '');
    const statusMatch =
      content.match(/(?:Status|Decision|State)\s*:\s*\*?\*?([A-Za-z _-]+)\*?\*?/i)?.[1]?.trim() ?? defaultStatus;
    const dateMatch = content.match(/(?:Date|Updated|Effective)\s*:\s*\*?\*?(\d{4}-\d{2}-\d{2})\*?\*?/i)?.[1] ?? '—';
    entries.push({
      id: idMatch.toUpperCase(),
      title: heading,
      status: statusMatch,
      date: dateMatch,
      filePath: relPath,
    });
  }
  return entries;
}

function parseTrackerFile(
  root: string,
  relPath: string,
  idPrefix: RegExp
): { openCount: number; recent: Array<{ id: string; summary: string; status: string }> } {
  const text = safeReadText(path.join(root, relPath));
  if (!text) return { openCount: 0, recent: [] };
  const stripped = text.replace(/```[\s\S]*?```/g, '');
  const recent: Array<{ id: string; summary: string; status: string }> = [];
  let openCount = 0;
  for (const line of stripped.split(/\r?\n/)) {
    if (!line.startsWith('|')) continue;
    const cells = line
      .split('|')
      .slice(1, -1)
      .map((c) => c.trim());
    if (cells.length < 3 || !idPrefix.test(cells[0])) continue;
    const statusCell = cells[cells.length - 1] || 'OPEN';
    const isClosed = /CLOSED|RESOLVED|DONE|MITIGATED|FIXED/i.test(statusCell);
    if (!isClosed) openCount += 1;
    recent.push({
      id: cells[0],
      summary: cells[1] || cells[2] || cells[0],
      status: statusCell,
    });
  }
  return { openCount, recent: recent.slice(0, 6) };
}

function parseTrackers(root: string): WorkspaceTrackerSummary {
  const err = parseTrackerFile(root, 'docs/error-tracker.md', /^(?:ERR|BUG|INC)-\d+/i);
  const risk = parseTrackerFile(root, 'docs/risk-register.md', /^(?:RISK|RSK)-\d+/i);
  return {
    errorsOpen: err.openCount,
    risksOpen: risk.openCount,
    recentErrors: err.recent,
    recentRisks: risk.recent,
  };
}

function scanLogs(root: string): WorkspaceLogSummary[] {
  const logDirs = [path.join(root, 'logs'), path.join(root, 'project-dashboard', 'logs')];
  const results: WorkspaceLogSummary[] = [];
  for (const dir of logDirs) {
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir)) {
      if (!name.endsWith('.log')) continue;
      const full = path.join(dir, name);
      try {
        const stat = fs.statSync(full);
        const content = fs.readFileSync(full, 'utf8');
        const allLines = content ? content.split(/\r?\n/).filter(Boolean) : [];
        results.push({
          file: normalizePosix(path.relative(root, full)),
          bytes: stat.size,
          lines: allLines.length,
          updatedAt: stat.mtime.toISOString(),
          tailLines: allLines.slice(-15),
        });
      } catch {
        // ignore unreadable log
      }
    }
  }
  return results;
}

function deriveSpecStatus(features: WorkspaceFeature[]): SpecStatus {
  if (features.length === 0) return 'PROTOTYPE';
  const statuses = features.map((f) => f.status.toUpperCase());
  if (statuses.every((s) => s.includes('APPROVED'))) return 'APPROVED';
  if (statuses.some((s) => s.includes('IN REVIEW') || s.includes('IN_REVIEW') || s.includes('APPROVED'))) {
    return 'IN_REVIEW';
  }
  if (statuses.some((s) => s.includes('DRAFT'))) return 'DRAFT';
  return 'PROTOTYPE';
}

export function scanWorkspace(explicitRoot?: string): WorkspaceScanResult {
  const workspaceRoot = resolveWorkspaceRoot(explicitRoot);
  const pkg = safeReadJson<{ name?: string; description?: string; version?: string }>(
    path.join(workspaceRoot, 'package.json')
  );
  const manifest = safeReadJson<{ version?: string }>(path.join(workspaceRoot, 'MANIFEST.json'));

  const projectName = pkg?.name || path.basename(workspaceRoot) || 'agentic-development-project';
  const description =
    pkg?.description || 'Universal Agentic-Development-Framework workspace connected to Project Dashboard';

  const gitBranch = runGit(workspaceRoot, ['rev-parse', '--abbrev-ref', 'HEAD']) || 'main';
  const gitStatusRaw = runGit(workspaceRoot, ['status', '--porcelain']) ?? '';
  const gitDirtyFiles = gitStatusRaw ? gitStatusRaw.split(/\r?\n/).filter(Boolean) : [];
  const gitDirtyCount = gitDirtyFiles.length;
  const gitUserName =
    runGit(workspaceRoot, ['config', 'user.name']) || os.userInfo().username || 'Developer';
  const gitUserEmail = runGit(workspaceRoot, ['config', 'user.email']) || 'dev@local.workspace';

  const logFormat = '%h%x1f%s%x1f%an%x1f%aI';
  const gitLogRaw = runGit(workspaceRoot, ['log', '-n', '12', `--pretty=format:${logFormat}`]) ?? '';
  const recentCommits: ScannedCommit[] = gitLogRaw
    ? gitLogRaw
        .split(/\r?\n/)
        .map((line) => {
          const [hash, subject, author, createdAt] = line.split('\x1f');
          return {
            hash: hash || '',
            subject: subject || '',
            author: author || gitUserName,
            createdAt: createdAt || new Date().toISOString(),
          };
        })
        .filter((c) => c.hash && c.subject)
    : [];

  const features = parseFeatures(workspaceRoot);
  const tasks = parseTasks(workspaceRoot);
  const commands = parseCommands(workspaceRoot);
  const decisions = parseDecisions(workspaceRoot);
  const adrs = parseGovernanceDocsDir(workspaceRoot, 'docs/adrs', 'Accepted');
  const changeRequests = parseGovernanceDocsDir(workspaceRoot, 'docs/changes', 'Proposed');
  const approvals = parseGovernanceDocsDir(workspaceRoot, 'docs/approvals', 'Pending');
  const trackers = parseTrackers(workspaceRoot);
  const logs = scanLogs(workspaceRoot);
  const inbox = readDashboardInbox(workspaceRoot);
  const techStack = detectTechStack(workspaceRoot);
  const specStatus = deriveSpecStatus(features);

  const approvedCount = features.filter((f) => f.status.toUpperCase().includes('APPROVED')).length;
  const doneTasks = tasks.filter((t) => t.status === 'done').length;
  let progress = 0;
  if (tasks.length > 0) {
    progress = Math.round((doneTasks / tasks.length) * 100);
  } else if (features.length > 0) {
    progress = Math.round((approvedCount / features.length) * 100);
  } else if (recentCommits.length > 0) {
    progress = 25;
  }

  const skillTriggersAvailable = fs.existsSync(path.join(workspaceRoot, '.agents', 'skills', 'skill-triggers.json'));
  const aeoReady =
    fs.existsSync(path.join(workspaceRoot, 'llms.txt')) ||
    fs.existsSync(path.join(workspaceRoot, '..', 'llms.txt')) ||
    fs.existsSync(path.join(workspaceRoot, '.agents', 'templates', 'aeo'));

  return {
    workspaceRoot,
    projectName,
    description,
    techStack,
    gitBranch,
    gitDirtyCount,
    gitDirtyFiles: gitDirtyFiles.slice(0, 25),
    gitUserName,
    gitUserEmail,
    recentCommits,
    specStatus,
    progress,
    features,
    tasks,
    commands,
    decisions,
    adrs,
    changeRequests,
    approvals,
    trackers,
    logs,
    inbox,
    frameworkVersion: manifest?.version ?? pkg?.version ?? '2.1.0',
    projectTopic: process.env.PROJECT_TOPIC || 'ADLC · Multi-Agent, 14-Team Ecosystem & FDE',
    hasProjectDashboard: fs.existsSync(path.join(workspaceRoot, 'project-dashboard')),
    skillTriggersAvailable,
    aeoReady,
    lastSyncedAt: new Date().toISOString(),
  };
}
