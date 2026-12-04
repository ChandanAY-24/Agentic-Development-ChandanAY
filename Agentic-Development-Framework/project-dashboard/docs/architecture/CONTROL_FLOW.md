# Control Flow Diagrams — `project-dashboard`

<!-- SDD-VIBE-3D-DIAGRAM -->
![In-IDE Project-Manager-Dashboard Architecture](../../../docs/diagrams/flow-mission-control-dashboard.svg)

## 1. Backend Request & Error Handling Pipeline

```mermaid
flowchart TD
    Req["Incoming HTTP Request"] --> LogIn["Log Request (Sanitized)"]
    LogIn --> Validate{"Valid Payload / Params?"}
    Validate -->|"No"| Err400["Return 400 Bad Request + Error JSON"]
    Validate -->|"Yes"| Route["Route Handler"]
    Route --> Service["Domain Service / DbAdapter"]
    Service --> DbOk{"DB Query Succeeded?"}
    DbOk -->|"No"| LogErr["Write Sanitized Error to logs/error.log"]
    LogErr --> Err500["Return 500 Internal Error"]
    DbOk -->|"Yes"| Res200["Return 200/201 JSON"]
```

## 2. Frontend Data Hydration & Fallback Control Flow

```mermaid
flowchart TD
    Mount["App Mounts"] --> Fetch["Fetch /api/v1/bootstrap"]
    Fetch --> Reachable{"Backend Reachable?"}
    Reachable -->|"Yes"| Hydrate["Hydrate State from SQLite/PostgreSQL"]
    Reachable -->|"No"| Seed["Load Local Seed State + Show Offline Banner"]
    Hydrate --> Ready["Render Active Route"]
    Seed --> Ready
```