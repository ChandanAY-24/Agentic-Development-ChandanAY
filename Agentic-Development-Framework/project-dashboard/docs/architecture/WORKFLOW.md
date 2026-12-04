# Workflow Diagrams — `project-dashboard`

<!-- SDD-VIBE-3D-DIAGRAM -->
![In-IDE Project-Manager-Dashboard Architecture](../../../docs/diagrams/flow-mission-control-dashboard.svg)

## 1. Developer Project Update & Dual-Budget Token Workflow

```mermaid
flowchart TB
    Start(["Developer Starts Work"]) --> SelectProj["Select Project (/projects)"]
    SelectProj --> Mode{"Task Complexity?"}
    Mode -->|"Architecture / Hard RCA / Security"| Full["Full-Potential Tier (Pro Model)"]
    Mode -->|"UI Shell / Feature Implementation"| Std["Standard Tier (Balanced Model)"]
    Mode -->|"Search / Log Tail / Formatting"| Lean["Lean-Burn Tier (Fast/Lite Model)"]

    Full --> Exec["Execute Work & Move Kanban Task"]
    Std --> Exec
    Lean --> Exec

    Exec --> Update["Post Project Update (commit/spec/milestone)"]
    Exec --> Emit["Log Token Telemetry Event"]
    Update --> CheckBudget{"Budget Threshold > 85%?"}
    Emit --> CheckBudget
    CheckBudget -->|"Yes"| Alert["Show Budget Warning on /home & Sidebar"]
    CheckBudget -->|"No"| Done(["Synced to SQLite / PostgreSQL"])
    Alert --> Done
```

## 2. Spec Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> PROTOTYPE
    PROTOTYPE --> DRAFT : UI Demo Approved
    DRAFT --> IN_REVIEW : Spec Check Passed
    IN_REVIEW --> APPROVED : Developer Sign-off
    APPROVED --> [*]
```