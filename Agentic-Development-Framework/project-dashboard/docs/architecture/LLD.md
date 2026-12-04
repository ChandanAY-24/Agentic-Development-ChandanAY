# Low-Level Design (LLD) — `project-dashboard`

<!-- SDD-VIBE-3D-DIAGRAM -->
![In-IDE Project-Manager-Dashboard Architecture](../../../docs/diagrams/flow-mission-control-dashboard.svg)

## 1. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    PROJECTS ||--o{ PROJECT_UPDATES : has
    PROJECTS ||--o{ TASKS : contains
    PROJECTS ||--o{ MEETINGS : schedules
    PROJECTS ||--o{ TOKEN_EVENTS : consumes
    MEMBERS ||--o{ TASKS : assigned_to
    MEMBERS ||--o{ TOKEN_EVENTS : attributed_to
    TASKS ||--o{ TOKEN_EVENTS : tracks

    PROJECTS {
        text id PK
        text name
        text repo_path
        text branch
        text tech_stack
        text spec_status
        text status
        integer progress
        text updated_at
    }
    PROJECT_UPDATES {
        text id PK
        text project_id FK
        text author_id FK
        text update_type
        text summary
        text commit_ref
        text created_at
    }
    TASKS {
        text id PK
        text project_id FK
        text assignee_id FK
        text title
        text status
        text priority
        text due_date
        integer estimated_tokens
    }
    MEETINGS {
        text id PK
        text project_id FK
        text title
        text scheduled_at
        integer duration_min
        text status
        text agenda
        integer session_tokens
    }
    MEMBERS {
        text id PK
        text name
        text role
        text kind
        text status
        text avatar_color
    }
    TOKEN_EVENTS {
        text id PK
        text project_id FK
        text task_id FK
        text member_id FK
        text model
        text tier
        text command
        integer input_tokens
        integer output_tokens
        integer cached_tokens
        real cost_usd
        text created_at
    }
    CHAT_MESSAGES {
        text id PK
        text sender_id FK
        text content
        text kind
        integer duration_sec
        text created_at
    }
    TEAM_BOARDS {
        text id PK
        text name
        text subtitle
        text member_ids
        text accent_style
    }
```

## 2. REST API Contracts (`/api/v1`)

| Method & Path | Purpose | Response |
| :--- | :--- | :--- |
| `GET /api/v1/health` | Service & active DB adapter health check | `{ ok, dbProvider, timestamp }` |
| `GET /api/v1/projects` | List all projects with latest update & token totals | `Project[]` |
| `POST /api/v1/projects` | Create a new tracked project | `201 Project` |
| `PATCH /api/v1/projects/:id` | Update project status (`active`, `paused`, `completed`), progress, or branch | `200 Project` |
| `POST /api/v1/projects/:id/updates` | Append a developer project update (commit/spec/release) | `201 ProjectUpdate` |
| `GET /api/v1/tasks` | List tasks (filterable by `projectId`, `status`) | `Task[]` |
| `POST /api/v1/tasks` | Create a task | `201 Task` |
| `PATCH /api/v1/tasks/:id` | Update task status (Kanban move), dueDate (Schedule drag), priority, or assignee | `200 Task` |
| `GET /api/v1/meetings` | List meetings (`upcoming` / `past`) | `Meeting[]` |
| `POST /api/v1/meetings` | Schedule a sync or agent review | `201 Meeting` |
| `PATCH /api/v1/meetings/:id` | Toggle meeting action items or update notes | `200 Meeting` |
| `GET /api/v1/team` | List human developers & AI agents with token attribution | `MemberSummary[]` |
| `GET /api/v1/boards` / `POST /api/v1/boards` | List or create team boards (`Core Team`, `Launch Crew`, etc.) | `TeamBoard[]` |
| `GET /api/v1/chat` / `POST /api/v1/chat` | List or append studio chat messages | `ChatMessage[]` |
| `GET /api/v1/telemetry/summary` | Dual-Budget totals (`lean`, `standard`, `full`), model & command breakdown, daily trend | `TelemetrySummary` |
| `POST /api/v1/telemetry/events` | Ingest a token event and compute USD cost from `model_pricing` | `201 TokenEvent` |
| `GET /api/v1/settings` / `PUT /api/v1/settings` | Read/update profile, appearance, budgets, model pricing, and DB preferences | `WorkspaceSettings` |
| `POST /api/v1/settings/test-db` | Verify active SQLite or PostgreSQL connection | `{ ok, provider, latencyMs }` |
| `POST /api/v1/workspace/reset` | Restore default seeded workspace data | `{ ok: true }` |