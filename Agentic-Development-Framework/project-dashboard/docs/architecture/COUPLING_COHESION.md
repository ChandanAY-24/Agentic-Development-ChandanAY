# Coupling & Cohesion Analysis — `project-dashboard`

<!-- SDD-VIBE-3D-DIAGRAM -->
![In-IDE Project-Manager-Dashboard Architecture](../../../docs/diagrams/flow-mission-control-dashboard.svg)

## 1. Module Cohesion Targets

| Module | Cohesion Type | Single Responsibility |
| :--- | :--- | :--- |
| `backend/src/db/adapter.ts` | Functional | Abstracts SQL execution across SQLite and PostgreSQL |
| `backend/src/services/telemetryService.ts` | Functional | Computes token USD cost, Dual-Budget ratios, and daily rollups |
| `backend/src/services/logger.ts` | Functional | Formats and redacts structured logs to `logs/*.log` |
| `backend/src/routes/*.ts` | Communicational | Thin HTTP transport validation & delegation to DB/services |
| `frontend/src/services/api.ts` | Communicational | Typed HTTP client + graceful offline fallback |
| `frontend/src/components/layout/*` | Logical/UI | Shared Frosted Glass shell, sidebar, topbar, command palette |

## 2. Dependency & Coupling Matrix (Acyclic)

```text
frontend/pages/*  --->  frontend/components/*  --->  frontend/styles/tokens.css
        |
        v
frontend/services/api.ts  === (REST JSON /api/v1) ===>  backend/routes/*
                                                              |
                                                              v
                                                      backend/services/*
                                                              |
                                                              v
                                                      backend/db/adapter.ts
                                                       /              \
                                             sqliteAdapter.ts    postgresAdapter.ts
```

## 3. Architectural Boundary Rules
- **Zero Circular Dependencies:** Routes never import other routes; `db/adapter.ts` never imports `routes/` or `services/`.
- **Strict SQL Isolation:** All SQL statements live inside `backend/src/db/` or repository functions, keeping route handlers thin and testable.
- **UI/Data Decoupling:** Frontend pages consume typed hooks/context and never embed raw `fetch` URLs.