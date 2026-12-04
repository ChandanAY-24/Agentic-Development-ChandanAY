export type SpecStatus = 'PROTOTYPE' | 'DRAFT' | 'IN_REVIEW' | 'APPROVED';
export type ProjectStatus = 'active' | 'paused' | 'completed';
export type TaskStatus = 'backlog' | 'in_progress' | 'review' | 'done';
export type Priority = 'low' | 'medium' | 'high' | 'critical';
export type TokenTier = 'lean' | 'standard' | 'full';
export type DbProvider = 'sqlite' | 'postgres';

export type ThemeMode = 'light' | 'dark';
export type PaletteId = 'lime' | 'apricot' | 'emerald' | 'ocean' | 'violet';
export type SurfaceStyle = 'glass' | 'solid';
export type RoundnessLevel = 'sharp' | 'rounded' | 'pill';
export type DensityLevel = 'compact' | 'comfortable';
export type TextSizeLevel = 'sm' | 'md' | 'lg';
export type HeadingFontId = 'jakarta' | 'space' | 'inter';

export interface AppearanceSettings {
  theme: ThemeMode;
  palette: PaletteId;
  customAccent?: string;
  surface: SurfaceStyle;
  roundness: RoundnessLevel;
  density: DensityLevel;
  textSize: TextSizeLevel;
  headingFont: HeadingFontId;
  calmerMotion: boolean;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  repoPath: string;
  branch: string;
  techStack: string[];
  specStatus: SpecStatus;
  status: ProjectStatus;
  progress: number;
  updatedAt: string;
  client?: string;
  budgetHours?: number;
  loggedHours?: number;
  startDate?: string;
  deadline?: string;
  color?: string;
}

export interface ProjectUpdate {
  id: string;
  projectId: string;
  authorId: string;
  updateType: 'commit' | 'spec' | 'milestone' | 'release';
  summary: string;
  commitRef?: string;
  createdAt: string;
}

export interface Task {
  id: string;
  projectId: string;
  assigneeId: string;
  title: string;
  status: TaskStatus;
  priority: Priority;
  dueDate: string;
  estimatedTokens: number;
  tier: TokenTier;
  estimatedHours?: number;
}

export type MeetingProvider = 'google_meet' | 'zoom' | 'webex' | 'custom';

export interface MeetingProviderStatus {
  provider: MeetingProvider;
  label: string;
  configured: boolean;
  supportsEmbed: boolean;
}

export interface Meeting {
  id: string;
  projectId: string;
  title: string;
  scheduledAt: string;
  durationMin: number;
  status: 'upcoming' | 'past';
  agenda: string;
  attendeeIds: string[];
  sessionTokens: number;
  actionItems: string[];
  completedActionItems?: number[];
  recordingDurationSec?: number;
  locationLabel?: string;
  provider?: MeetingProvider;
  meetingUrl?: string;
  externalMeetingId?: string;
  passcode?: string;
  recordingUrl?: string;
  embeddable?: boolean;
  presentationMode?: boolean;
}

export interface Member {
  id: string;
  name: string;
  role: string;
  kind: 'human' | 'agent';
  status: 'online' | 'focus' | 'offline';
  avatarInitials: string;
  accentColor: string;
  defaultTier?: TokenTier;
  weeklyCapacityHours?: number;
  loggedHours?: number;
}

export type ChatExecutionMode = 'deterministic' | 'cli' | 'llm';
export type ChatEnginePreference = 'hybrid' | 'deterministic' | 'cli' | 'llm';

export interface ChatCitation {
  path: string;
  lineRange?: string;
  label: string;
  verified: boolean;
  targetType?: 'file' | 'commit' | 'route' | 'external';
  href?: string;
}

export interface IntentGateOption {
  id: string;
  label: string;
  description?: string;
}

export interface IntentGatePayload {
  status: 'needs_clarification' | 'confirmed';
  question: string;
  dimension: 'scope' | 'architecture' | 'spec' | 'security' | 'non_goals';
  options: IntentGateOption[];
  originalInstruction: string;
  selectedOptionId?: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  content: string;
  kind: 'text' | 'voice' | 'intent_gate';
  durationSec?: number;
  threadId?: string;
  targetAgent?: string;
  mode?: ChatExecutionMode;
  citations?: ChatCitation[];
  intentGate?: IntentGatePayload;
  tokensUsed?: number;
  createdAt: string;
}

export interface ChatContextSummary {
  projectName: string;
  projectRoot: string;
  branch: string;
  specStatus: SpecStatus;
  dirtyCount: number;
  pendingInboxCount: number;
  featuresCount: number;
  isSddVibe: boolean;
  remoteOriginUrl?: string;
  engineMode: ChatEnginePreference;
  availableProviders: {
    cli: boolean;
    gemini: boolean;
    openai: boolean;
    anthropic: boolean;
    ollama: boolean;
  };
}

export interface TeamBoard {
  id: string;
  name: string;
  subtitle: string;
  memberIds: string[];
  accentStyle: string;
}

export interface TokenEvent {
  id: string;
  projectId: string;
  taskId?: string;
  memberId: string;
  model: string;
  tier: TokenTier;
  command: string;
  inputTokens: number;
  outputTokens: number;
  cachedTokens: number;
  costUsd: number;
  createdAt: string;
}

export interface ModelPricing {
  model: string;
  tier: TokenTier;
  inputPer1M: number;
  outputPer1M: number;
  cachedPer1M: number;
}

export interface NotificationPreferences {
  mentions: boolean;
  meetingReminders: boolean;
  budgetAlerts: boolean;
  weeklyDigest: boolean;
}

export interface WorkspaceSettings {
  developerName: string;
  developerRole: string;
  email: string;
  workspaceRoot: string;
  dbProvider: DbProvider;
  databaseUrl: string;
  dailyTokenBudget: number;
  monthlyUsdBudget: number;
  leanTargetPct: number;
  glassBlurIntensity: 'subtle' | 'medium' | 'high';
  meetingsEnabled?: boolean;
  customMeetBaseUrl?: string;
  notifications?: NotificationPreferences;
  chatEngineMode?: ChatEnginePreference;
  chatLlmProvider?: 'gemini' | 'openai' | 'anthropic' | 'ollama';
  chatLlmModel?: string;
  chatContextBudget?: number;
  modelPricing: ModelPricing[];
}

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
  category?: 'workflow' | 'team';
}

export interface WorkspaceDecision {
  id: string;
  date: string;
  decision: string;
  status: string;
  owner: string;
}

export interface WorkspaceLogSummary {
  file: string;
  bytes: number;
  lines: number;
  updatedAt: string;
  tailLines?: string[];
}

export interface DashboardInboxItem {
  id: string;
  createdAt: string;
  kind: string;
  target: string;
  instruction: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'DONE';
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

export interface WorkspaceContextInfo {
  workspaceRoot: string;
  gitBranch: string;
  gitDirtyCount: number;
  gitDirtyFiles?: string[];
  frameworkVersion: string;
  projectTopic?: string;
  features: WorkspaceFeature[];
  commands: WorkspaceCommand[];
  decisions: WorkspaceDecision[];
  adrs?: WorkspaceDocEntry[];
  changeRequests?: WorkspaceDocEntry[];
  approvals?: WorkspaceDocEntry[];
  trackers?: WorkspaceTrackerSummary;
  logs: WorkspaceLogSummary[];
  inbox?: DashboardInboxItem[];
  skillTriggersAvailable?: boolean;
  aeoReady?: boolean;
  lastSyncedAt: string;
}

export interface WorkspaceCheckResult {
  docsOk: boolean;
  manifestOk: boolean;
  aeoOk?: boolean;
  aiSecurityOk?: boolean;
  docsOutput: string;
  manifestOutput: string;
  aeoOutput?: string;
  aiSecurityOutput?: string;
  checkedAt: string;
}

export interface SkillResolutionResult {
  context?: {
    phase?: string | null;
    command?: string | null;
    team?: string | null;
    track: string;
    fde?: boolean;
  };
  active: Array<{
    name: string;
    skill_path?: string;
    mode: string;
    priority: number;
    matched_by?: string;
    why_now?: string;
  }>;
  team_context?: {
    team_id?: string;
    name?: string;
    command?: string;
    step?: string;
    teams?: string[];
    best_git_ref?: { repo: string; url: string; tier?: string; reason?: string };
  } | null;
  best_git_refs?: Array<{ repo: string; url: string; tier?: string; reason?: string }>;
}

export interface WorkspaceSnapshot {
  projects: Project[];
  updates: ProjectUpdate[];
  tasks: Task[];
  meetings: Meeting[];
  members: Member[];
  tokenEvents: TokenEvent[];
  settings: WorkspaceSettings;
  chatMessages?: ChatMessage[];
  teamBoards?: TeamBoard[];
  workspaceContext?: WorkspaceContextInfo;
}

export interface UndoToastState {
  id: string;
  message: string;
  onUndo: () => void;
}