# UML Class & Sequence Diagrams — `project-dashboard`

<!-- SDD-VIBE-3D-DIAGRAM -->
![In-IDE Project-Manager-Dashboard Architecture](../../../docs/diagrams/flow-mission-control-dashboard.svg)

## 1. Domain Class Diagram

```mermaid
classDiagram
    class Project {
        +string id
        +string name
        +string repoPath
        +string branch
        +string techStack
        +SpecStatus specStatus
        +number progress
        +addUpdate(update)
    }
    class ProjectUpdate {
        +string id
        +string projectId
        +string updateType
        +string summary
        +string commitRef
        +string createdAt
    }
    class Task {
        +string id
        +string projectId
        +string title
        +TaskStatus status
        +Priority priority
        +number estimatedTokens
        +move(newStatus)
    }
    class TokenEvent {
        +string id
        +string projectId
        +string model
        +TokenTier tier
        +string command
        +number inputTokens
        +number outputTokens
        +number cachedTokens
        +number costUsd
    }
    class DbAdapter {
        <<interface>>
        +query(sql, params)
        +execute(sql, params)
        +transaction(fn)
        +ping()
    }

    Project "1" --> "*" ProjectUpdate
    Project "1" --> "*" Task
    Project "1" --> "*" TokenEvent
```

## 2. Kanban Move & Optimistic UI Sequence

```mermaid
sequenceDiagram
    participant UI as ProjectsPage (Kanban)
    participant API as services/api.ts
    participant BE as PATCH /api/v1/tasks/:id
    participant DB as DbAdapter

    UI->>UI: Optimistically move task card to target column
    UI->>API: updateTaskStatus(taskId, newStatus)
    API->>BE: PATCH { status: newStatus }
    BE->>DB: UPDATE tasks SET status = ? WHERE id = ?
    DB-->>BE: updated row
    BE-->>API: 200 OK (Task)
    API-->>UI: Reconcile state
```