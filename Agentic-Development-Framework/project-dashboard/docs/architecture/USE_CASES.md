# Use Case Diagram & Specifications — `project-dashboard`

<!-- SDD-VIBE-3D-DIAGRAM -->
![In-IDE Project-Manager-Dashboard Architecture](../../../docs/diagrams/flow-mission-control-dashboard.svg)

```mermaid
flowchart LR
    Dev(["Developer"])
    Lead(["Tech Lead"])
    Agent(["AI Agent / Telemetry Emitter"])

    subgraph Workspace["project-dashboard"]
        UC1["UC-01: Track Project & Post Update"]
        UC2["UC-02: Manage Kanban Board & Tasks"]
        UC3["UC-03: Log & Monitor Dual-Budget Tokens"]
        UC4["UC-04: Schedule Dev Syncs & Reviews"]
        UC5["UC-05: Inspect Team & Agent Attribution"]
        UC6["UC-06: Analyze Velocity & Token Telemetry"]
        UC7["UC-07: Configure DB Provider & Budgets"]
    end

    Dev --> UC1
    Dev --> UC2
    Dev --> UC3
    Dev --> UC4
    Dev --> UC7
    Lead --> UC5
    Lead --> UC6
    Agent --> UC3
```

## Primary Use Cases

| ID | Use Case | Primary Actor | Outcome |
| :--- | :--- | :--- | :--- |
| `UC-01` | Track Project & Post Update | Developer | Project repo, branch, spec status, and update log persisted in DB |
| `UC-02` | Manage Kanban Board & Tasks | Developer | Tasks created and moved across `backlog`, `in_progress`, `review`, `done` |
| `UC-03` | Log & Monitor Dual-Budget Tokens | Developer / AI Agent | Token event priced and attributed to `lean`, `standard`, or `full` tier |
| `UC-04` | Schedule Dev Syncs & Reviews | Developer | Upcoming/past meetings and action items tracked with session token cost |
| `UC-05` | Inspect Team & Agent Attribution | Tech Lead | Per-member and per-agent workload and token efficiency visible |
| `UC-06` | Analyze Velocity & Token Telemetry | Tech Lead / Developer | Daily burn chart, command breakdown, and productivity metrics rendered |
| `UC-07` | Configure DB Provider & Budgets | Developer | SQLite/PostgreSQL adapter verified; model pricing and budget caps updated |