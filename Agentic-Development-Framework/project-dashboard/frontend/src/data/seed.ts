import { WorkspaceSnapshot } from '../types';

export const EMPTY_SNAPSHOT: WorkspaceSnapshot = {
  projects: [],
  updates: [],
  tasks: [],
  meetings: [],
  members: [],
  tokenEvents: [],
  chatMessages: [],
  teamBoards: [],
  settings: {
    developerName: 'Developer',
    developerRole: 'Developer',
    email: 'dev@local.workspace',
    workspaceRoot: '',
    dbProvider: 'sqlite',
    databaseUrl: 'file:./data/project-dashboard.db',
    dailyTokenBudget: 250000,
    monthlyUsdBudget: 45,
    leanTargetPct: 65,
    glassBlurIntensity: 'medium',
    meetingsEnabled: false,
    customMeetBaseUrl: '',
    modelPricing: [
      { model: 'gemini-2.5-flash-lite', tier: 'lean', inputPer1M: 0.1, outputPer1M: 0.4, cachedPer1M: 0.025 },
      { model: 'gemini-3.0-flash', tier: 'standard', inputPer1M: 0.5, outputPer1M: 2.0, cachedPer1M: 0.125 },
      { model: 'gemini-3.1-pro', tier: 'full', inputPer1M: 2.5, outputPer1M: 10.0, cachedPer1M: 0.625 },
    ],
  },
};

export const SEED_SNAPSHOT = EMPTY_SNAPSHOT;
