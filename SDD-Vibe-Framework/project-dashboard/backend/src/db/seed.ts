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
    modelPricing: [
      { model: 'gemini-2.5-flash-lite', tier: 'lean', inputPer1M: 0.1, outputPer1M: 0.4, cachedPer1M: 0.025 },
      { model: 'gemini-3.0-flash', tier: 'standard', inputPer1M: 0.5, outputPer1M: 2.0, cachedPer1M: 0.125 },
      { model: 'gemini-3.1-pro', tier: 'full', inputPer1M: 2.5, outputPer1M: 10.0, cachedPer1M: 0.625 },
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
