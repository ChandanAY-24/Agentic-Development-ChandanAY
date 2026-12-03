CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  repo_path TEXT NOT NULL,
  branch TEXT NOT NULL,
  tech_stack TEXT NOT NULL,
  spec_status TEXT NOT NULL,
  status TEXT NOT NULL,
  progress INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS project_updates (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  author_id TEXT NOT NULL,
  update_type TEXT NOT NULL,
  summary TEXT NOT NULL,
  commit_ref TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  assignee_id TEXT NOT NULL,
  title TEXT NOT NULL,
  status TEXT NOT NULL,
  priority TEXT NOT NULL,
  due_date TEXT NOT NULL,
  estimated_tokens INTEGER NOT NULL DEFAULT 0,
  tier TEXT NOT NULL DEFAULT 'standard'
);

CREATE TABLE IF NOT EXISTS meetings (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  title TEXT NOT NULL,
  scheduled_at TEXT NOT NULL,
  duration_min INTEGER NOT NULL,
  status TEXT NOT NULL,
  agenda TEXT NOT NULL,
  attendee_ids TEXT NOT NULL,
  session_tokens INTEGER NOT NULL DEFAULT 0,
  action_items TEXT NOT NULL,
  completed_action_items TEXT NOT NULL DEFAULT '[]',
  provider TEXT NOT NULL DEFAULT 'custom',
  meeting_url TEXT NOT NULL DEFAULT '',
  external_meeting_id TEXT NOT NULL DEFAULT '',
  passcode TEXT NOT NULL DEFAULT '',
  location_label TEXT NOT NULL DEFAULT 'Video call',
  recording_url TEXT NOT NULL DEFAULT '',
  embeddable BOOLEAN NOT NULL DEFAULT FALSE,
  presentation_mode BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS members (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  kind TEXT NOT NULL,
  status TEXT NOT NULL,
  avatar_initials TEXT NOT NULL,
  accent_color TEXT NOT NULL,
  default_tier TEXT
);

CREATE TABLE IF NOT EXISTS token_events (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  task_id TEXT,
  member_id TEXT NOT NULL,
  model TEXT NOT NULL,
  tier TEXT NOT NULL,
  command TEXT NOT NULL,
  input_tokens INTEGER NOT NULL,
  output_tokens INTEGER NOT NULL,
  cached_tokens INTEGER NOT NULL,
  cost_usd DOUBLE PRECISION NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  id TEXT PRIMARY KEY,
  payload TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id TEXT PRIMARY KEY,
  sender_id TEXT NOT NULL,
  content TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'text',
  duration_sec INTEGER NOT NULL DEFAULT 0,
  thread_id TEXT NOT NULL DEFAULT 'main',
  target_agent TEXT,
  mode TEXT NOT NULL DEFAULT 'deterministic',
  citations_json TEXT,
  intent_gate_json TEXT,
  tokens_used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS team_boards (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  member_ids TEXT NOT NULL,
  accent_style TEXT NOT NULL DEFAULT 'peach'
);

CREATE INDEX IF NOT EXISTS idx_project_updates_project_id ON project_updates(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_project_id ON tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_token_events_project_id ON token_events(project_id);
CREATE INDEX IF NOT EXISTS idx_token_events_created_at ON token_events(created_at);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at ON chat_messages(created_at);
CREATE INDEX IF NOT EXISTS idx_chat_messages_thread_id ON chat_messages(thread_id);
