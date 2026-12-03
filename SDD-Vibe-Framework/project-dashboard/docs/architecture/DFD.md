# Data Flow Diagrams (DFD) — `project-dashboard`

<!-- SDD-VIBE-3D-DIAGRAM -->
![In-IDE Project-Manager-Dashboard Architecture](../../../docs/diagrams/flow-mission-control-dashboard.svg)

## Level 0 — Context Diagram

```mermaid
flowchart LR
    Dev(["Developer"]) -->|"Project Updates, Tasks, Settings"| Sys["project-dashboard System"]
    Agent(["AI Coding Agent / CLI"]) -->|"Token Telemetry Events"| Sys
    Sys -->|"Dashboards, Kanban, Burn Gauges, Logs"| Dev
```

## Level 1 — Core Subsystems

```mermaid
flowchart TB
    Dev(["Developer"]) -->|"1. Create/Move Task & Post Update"| P1["1.0 Project & Task Engine"]
    Dev -->|"2. Schedule Sync / Edit Profile"| P2["2.0 Sync, Team & Calendar Engine"]
    Agent(["AI Agent / Manual Entry"]) -->|"3. Emit Token Usage"| P3["3.0 Token Telemetry Engine"]

    P1 <-->|"Read/Write"| DB[("D1: SQLite / PostgreSQL")]
    P2 <-->|"Read/Write"| DB
    P3 <-->|"Read Pricing / Write Events"| DB

    P3 -->|"4. Compute Dual-Budget Metrics"| P4["4.0 Analytics & Burn Aggregator"]
    DB --> P4
    P4 -->|"KPIs, Tier Ratios, Heatmap"| Dev
```

## Level 2 — Token Telemetry Ingestion & Costing Flow

```mermaid
sequenceDiagram
    participant C as Client / Agent
    participant API as POST /api/v1/telemetry/events
    participant SVC as telemetryService
    participant DB as DbAdapter (SQLite/PG)

    C->>API: { projectId, model, tier, command, inputTokens, outputTokens, cachedTokens }
    API->>SVC: validateAndPriceEvent(payload)
    SVC->>DB: SELECT pricing FROM model_pricing WHERE model = ?
    DB-->>SVC: { inputPer1M, outputPer1M, cachedPer1M }
    SVC->>SVC: costUsd = calcCost(tokens, pricing)
    SVC->>DB: INSERT INTO token_events (...)
    DB-->>SVC: persisted row
    SVC-->>API: 201 TokenEvent + updated budget status
    API-->>C: JSON response
```