import { DbAdapter } from './adapter.js';
import { resolveWorkspaceRoot, scanWorkspace } from '../services/workspaceScanner.js';
import { syncWorkspaceToDb } from '../services/workspaceSync.js';

export function buildDefaultSettings(explicitRoot?: string) {
  const root = resolveWorkspaceRoot(explicitRoot);
  const scan = scanWorkspace(root);
  return {
    developerName: scan.gitUserName,
    developerRole: 'Developer',
    email: scan.gitUserEmail,
    workspaceRoot: scan.workspaceRoot,
    dbProvider: 'sqlite',
    databaseUrl: 'file:./data/project-dashboard.db',
    dailyTokenBudget: 250000,
    monthlyUsdBudget: 45,
    leanTargetPct: 65,
    glassBlurIntensity: 'medium',
    meetingsEnabled: false,
    customMeetBaseUrl: '',
    notifications: {
      mentions: true,
      meetingReminders: true,
      budgetAlerts: true,
      weeklyDigest: false,
    },
    modelPricing: [
      { model: 'gemini-2.5-flash-lite', tier: 'lean', inputPer1M: 0.1, outputPer1M: 0.4, cachedPer1M: 0.025 },
      { model: 'gemini-2.5-flash', tier: 'standard', inputPer1M: 0.3, outputPer1M: 2.5, cachedPer1M: 0.075 },
      { model: 'gemini-2.5-pro', tier: 'full', inputPer1M: 1.25, outputPer1M: 10.0, cachedPer1M: 0.31 },
      { model: 'gemini-3.0-flash', tier: 'standard', inputPer1M: 0.5, outputPer1M: 2.0, cachedPer1M: 0.125 },
      { model: 'gemini-3.1-pro', tier: 'full', inputPer1M: 2.5, outputPer1M: 10.0, cachedPer1M: 0.625 },
      { model: 'claude-3-5-haiku', tier: 'lean', inputPer1M: 0.8, outputPer1M: 4.0, cachedPer1M: 0.08 },
      { model: 'claude-3-7-sonnet', tier: 'full', inputPer1M: 3.0, outputPer1M: 15.0, cachedPer1M: 0.3 },
      { model: 'claude-sonnet-4', tier: 'full', inputPer1M: 3.0, outputPer1M: 15.0, cachedPer1M: 0.3 },
      { model: 'gpt-4o-mini', tier: 'lean', inputPer1M: 0.15, outputPer1M: 0.6, cachedPer1M: 0.075 },
      { model: 'gpt-4o', tier: 'standard', inputPer1M: 2.5, outputPer1M: 10.0, cachedPer1M: 1.25 },
      { model: 'gpt-4.1', tier: 'full', inputPer1M: 2.0, outputPer1M: 8.0, cachedPer1M: 0.5 },
      { model: 'o3-mini', tier: 'full', inputPer1M: 1.1, outputPer1M: 4.4, cachedPer1M: 0.55 },
      { model: 'deepseek-v3', tier: 'standard', inputPer1M: 0.27, outputPer1M: 1.1, cachedPer1M: 0.07 },
      { model: 'deepseek-r1', tier: 'full', inputPer1M: 0.55, outputPer1M: 2.19, cachedPer1M: 0.14 },
      { model: 'qwen2.5-coder-32b', tier: 'standard', inputPer1M: 0.2, outputPer1M: 0.6, cachedPer1M: 0.05 },
      { model: 'qwen3-32b', tier: 'standard', inputPer1M: 0.2, outputPer1M: 0.6, cachedPer1M: 0.05 },
      { model: 'qwen3-235b-a22b', tier: 'full', inputPer1M: 0.4, outputPer1M: 1.6, cachedPer1M: 0.1 },
      { model: 'kimi-k1.5', tier: 'standard', inputPer1M: 0.5, outputPer1M: 2.0, cachedPer1M: 0.125 },
      { model: 'kimi-k2', tier: 'full', inputPer1M: 0.6, outputPer1M: 2.5, cachedPer1M: 0.15 },
      { model: 'codestral-25.01', tier: 'standard', inputPer1M: 0.3, outputPer1M: 0.9, cachedPer1M: 0.075 },
      { model: 'mistral-small-3', tier: 'lean', inputPer1M: 0.1, outputPer1M: 0.3, cachedPer1M: 0.025 },
      { model: 'mistral-large-2', tier: 'full', inputPer1M: 2.0, outputPer1M: 6.0, cachedPer1M: 0.5 },
    ],
  };
}

export const DEFAULT_SETTINGS = buildDefaultSettings();

export async function seedDatabase(db: DbAdapter): Promise<void> {
  const settingsRows = await db.query<{ id: string; payload: string }>(
    'SELECT id, payload FROM settings WHERE id = ?',
    ['default']
  );

  let workspaceRoot = resolveWorkspaceRoot();
  if (settingsRows.length === 0) {
    const defaults = buildDefaultSettings(workspaceRoot);
    workspaceRoot = defaults.workspaceRoot;
    await db.execute(`INSERT INTO settings (id, payload) VALUES (?, ?)`, [
      'default',
      JSON.stringify(defaults),
    ]);
  } else {
    try {
      const parsed = JSON.parse(settingsRows[0].payload) as { workspaceRoot?: string };
      if (parsed.workspaceRoot) workspaceRoot = resolveWorkspaceRoot(parsed.workspaceRoot);
    } catch {
      // keep resolved default
    }
  }

  await syncWorkspaceToDb(db, workspaceRoot);
}
