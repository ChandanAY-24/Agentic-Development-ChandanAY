# Project Dashboard — Universal Run Guide

<!-- SDD-VIBE-3D-DIAGRAM -->
![In-IDE Project-Manager-Dashboard Architecture](../docs/diagrams/flow-mission-control-dashboard.svg)

This guide explains how to run **Project Dashboard** for **any** project using `SDD-Vibe-Framework` so it stays **live and automatically synchronized** with your repository, `docs/`, `.agents/commands/`, `git` history, and `logs/`.

---

## 1. Prerequisites

- **Node.js** `>= 18.0.0` (verified with Node 22+)
- **npm** (or `npm.cmd` on Windows PowerShell if script execution policy restricts `npm.ps1`)
- **Git** (optional, recommended for automatic branch, status, and commit feed sync)
- **Python 3.9+** (optional, for `scripts/check_docs.py` and `scripts/manifest.py --check`)

---

## 2. How Universal Auto-Discovery & Live Sync Work

You do **not** need to hardcode any project name, developer name, or file path:

1. **Workspace Root Discovery**:
   - By default, the backend walks up from the current working directory looking for `AGENTS.md` + `docs/spec.md`.
   - To point the dashboard at a different SDD-Vibe project anywhere on your machine, set `SDD_WORKSPACE_ROOT=/path/to/your-project` in `project-dashboard/backend/.env` **or** update **Workspace Root** in **Settings → Workspace & DB** in the UI.
2. **Always-Updated Live Sync (SSE + File Watcher)**:
   - The backend watches `docs/`, `docs/features/`, `.agents/commands/`, `logs/`, and `.git/logs/` for changes.
   - Whenever you or an AI agent edit `docs/spec.md`, `docs/task.md`, `docs/decision-log.md`, commit code, or write logs, the backend re-syncs automatically and pushes a `workspace-updated` Server-Sent Event (`/api/v1/workspace/events`) to the open browser tab—no manual refresh needed.
   - You can also click **Sync Workspace** on `/home` at any time to trigger an immediate re-scan.
3. **Zero Fake Data**:
   - Projects, branches, commits, feature specs (`FEAT-###`), tasks (`TASK-###`), slash commands (`*-ca-agent`), and developer identity (`git config user.name`) are read directly from your live workspace.

---

## 3. Quick Start (First-Time Setup)

### Step 1: Install Dependencies

From `SDD-Vibe-Framework/project-dashboard`:

```bash
cd backend
npm install

cd ../frontend
npm install
```

*(Windows PowerShell users: if `npm` is blocked by ExecutionPolicy, use `npm.cmd install`.)*

### Step 2: Optional Environment Configuration

```bash
cd backend
cp .env.example .env
```

Default settings work out of the box with local **SQLite** (`./data/project-dashboard.db`) and automatic workspace discovery:

```env
PORT=4000
DB_PROVIDER=sqlite
DATABASE_URL=./data/project-dashboard.db
# Optional: override auto-detected SDD-Vibe-Framework project root
# SDD_WORKSPACE_ROOT=/absolute/path/to/your-project
```

To use **PostgreSQL** instead of SQLite:

```env
DB_PROVIDER=postgres
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/project_dashboard
```

---

## 4. Running the Dashboard

### Option A: Single-Command Trigger (Recommended)

From `SDD-Vibe-Framework/`:

```bash
# Start backend (:4000) + frontend (:3000) together
npm run dashboard

# Or alias:
npm run project-dashboard

# Open directly to Charts & Token Telemetry (/analytics):
npm run dashboard:charts
```

Or run the launcher script directly (with optional `--charts`, `--open`, `--install`):

```bash
node scripts/run_dashboard.js --charts --open
```

**Chat / Agent Triggers:** In your IDE AI chat, type `/dashboard-ca-agent`, `/dashboard`, `dashboard`, `/project-dashboard`, or `project dashboard` (add `charts` or `analytics` to open the charts view).

### Option B: Two Terminals (Manual Development)

**Terminal 1 — Backend API (`http://localhost:4000`):**
```bash
cd SDD-Vibe-Framework/project-dashboard/backend
npm run dev
```

**Terminal 2 — Frontend UI (`http://localhost:3000`):**
```bash
cd SDD-Vibe-Framework/project-dashboard/frontend
npm run dev
```

Open **`http://localhost:3000`** (or **`http://localhost:3000/analytics`** for charts) in your browser.

### Option C: Tests & Production Build (`SDD-Vibe-Framework` Root)

```bash
# Run backend tests
npm run dashboard:test

# Build backend + frontend for production
npm run dashboard:build
```

---

## 5. Logging Real AI Token Telemetry

To record real token usage from AI agent runs or CLI scripts into the dashboard's **Dual-Budget Token Telemetry** (`/analytics` & `/home`), use the universal CLI helper (works **both online and offline**):

```bash
python scripts/log_telemetry.py \
  --model gemini-3.0-flash \
  --tier standard \
  --command /implement-ca-agent \
  --input 12000 \
  --output 3400 \
  --cached 4000
```

- If the backend (`http://localhost:4000`) is running, it posts directly and updates the UI in real time.
- If the backend is offline, it queues the event to `logs/telemetry.jsonl`, which is automatically ingested on the next dashboard startup or sync.

You can also post directly via HTTP:

```bash
curl -X POST http://localhost:4000/api/v1/telemetry/events \
  -H "Content-Type: application/json" \
  -d '{
    "model": "gemini-3.0-flash",
    "tier": "standard",
    "command": "/implement-ca-agent",
    "inputTokens": 12000,
    "outputTokens": 3400,
    "cachedTokens": 4000
  }'
```

---

## 6. SDD Specs, Quality Gate & Troubleshooting

- **Live Quality Gate**: Open **Projects → SDD Specs & Gate** in the UI and click **Run check_docs & manifest** to execute `scripts/check_docs.py` and `scripts/manifest.py --check` directly from the dashboard.
- **Dashboard → Agent Development Loop**: Creating tasks, updating task statuses, using **Send to Agent** in **Projects → SDD Specs & Gate**, or typing `/develop <instruction>` in **Project Chat** writes `PENDING` items to `docs/dashboard-inbox.md` and syncs tasks to `docs/task.md`. Agents check `docs/dashboard-inbox.md` (or `GET http://localhost:4000/api/v1/agent/pending`) and mark items `DONE` when implemented. Optionally set `AGENT_CLI_CMD` in `backend/.env` to trigger a local CLI agent automatically.
- **New Project Cleanup**: When adopting `SDD-Vibe-Framework` in a new repository, run `python scripts/init_project.py --clean-samples` to remove sample specs and reset any stale `project-dashboard/backend/data/*.db` files.

- **Run Backend Tests**:
  ```bash
  cd SDD-Vibe-Framework/project-dashboard/backend
  npm test
  ```
- **Build Frontend & Backend**:
  ```bash
  cd SDD-Vibe-Framework/project-dashboard/backend && npm run build
  cd ../frontend && npm run build
  ```
- **Reset Cached DB & Re-Sync From Disk**:
  - Call `POST http://localhost:4000/api/v1/workspace/reset` or use **Settings → Data & Help → Reset Workspace Data** to wipe local DB rows and re-populate cleanly from your current `workspaceRoot`.
- **Logs**:
  - Runtime logs are written to `project-dashboard/logs/server.log` and `project-dashboard/logs/error.log`.