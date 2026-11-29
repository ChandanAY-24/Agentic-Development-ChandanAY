# Project Dashboard — Universal Developer Project & Token Telemetry Workspace

A local-first, full-stack **Developer Project Update & Dual-Budget Token Telemetry Dashboard** built inside `SDD-Vibe-Framework/project-dashboard`.

## Features

- **7-Route Workspace Architecture** (Frosted Glass + Lime Accent):
  - `/home` — **Developer Command Center**: Active projects, latest developer updates (commits, branches, spec transitions), today's tasks, and Dual-Budget Token Telemetry pulse.
  - `/projects` — **Board · Projects**: Universal project & task tracker with Kanban Board, List, and Projects Grid views, local repo paths, spec status (`PROTOTYPE` → `DRAFT` → `IN REVIEW` → `APPROVED`), and per-project/task token badges.
  - `/meetings` — **Upcoming · Meetings**: Dev syncs, architecture reviews, and AI agent handoff sessions (`Upcoming`, `Past`, `Action Items`) with session token cost.
  - `/team` — **Overview · Team**: Hybrid Human + AI Agent roster with workload and token attribution.
  - `/analytics` — **Productivity · Analytics**: Developer velocity + Dual-Budget Token Telemetry Hub (`Lean-Burn`, `Standard`, `Full-Potential` model tiers, input/output/cached tokens, per-command breakdown).
  - `/calendar` — **Month · Calendar**: Developer schedule with milestones, release dates, syncs, and daily token burn heatmap.
  - `/settings` — **Profile · Settings**: Developer profile, model pricing table, Dual-Budget caps, and **selectable database adapter** (`SQLite` local default or `PostgreSQL`).

## Directory Structure

```text
project-dashboard/
├── frontend/          # React + Vite + TypeScript + Tailwind CSS
├── backend/           # Node.js + Fastify + Pluggable DB (SQLite | PostgreSQL)
├── docs/
│   ├── architecture/  # HLD, LLD, DFD, Use Cases, Workflow, UML, Control Flow, Coupling & Cohesion
│   └── features/      # Living SDD feature specifications
├── logs/              # Sanitized runtime dev/server/test/error logs
├── GEMINI.md          # Project memory & operational governance
├── LICENSE            # MIT License
└── README.md
```

## Quick Start (Local Machine)

See the full **[RUN_GUIDE.md](RUN_GUIDE.md)** for universal project setup, live auto-sync (`SSE` + file watcher), PostgreSQL configuration, and token telemetry ingestion.

### 1. Backend (`http://localhost:4000`)
```bash
cd backend
cp .env.example .env   # Optional: set DB_PROVIDER=sqlite (default) or postgres + DATABASE_URL
npm install
npm run dev
```

### 2. Frontend (`http://localhost:3000`)
```bash
cd frontend
npm install
npm run dev
```

### 3. Run Tests
```bash
cd backend && npm test
cd ../frontend && npm run build
```

## License

MIT License — see [LICENSE](LICENSE).
