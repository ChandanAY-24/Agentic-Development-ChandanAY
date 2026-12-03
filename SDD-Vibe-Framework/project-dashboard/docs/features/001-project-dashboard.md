# Feature 001 — Universal Project & Dual-Budget Token Telemetry Dashboard

> **Feature ID:** FEAT-001  
> **Version:** 1.1.0  
> **Status:** APPROVED  
> **Owner:** Project Dashboard Team

<!-- SDD-VIBE-3D-DIAGRAM -->
![In-IDE Project-Manager-Dashboard Architecture](../../../docs/diagrams/flow-mission-control-dashboard.svg)

## Summary
Local-first, full-stack SDD-Vibe developer command center with live workspace synchronization (`SSE` + file watcher), Kanban/Timeline project management, Team Board scoping, Dual-Budget Token Telemetry (`lean`, `standard`, `full`), Governance & Spec Viewer (`docs/spec.md`, `docs/adrs/`, `docs/changes/`, `docs/approvals/`, `docs/error-tracker.md`, `docs/risk-register.md`), and pluggable SQLite/PostgreSQL persistence.

## Acceptance Criteria
1. **Live Workspace Sync**: Automatically scans `docs/`, `docs/features/`, `docs/adrs/`, `docs/changes/`, `docs/approvals/`, `.agents/commands/`, `logs/`, and `.git/`.
2. **Full CRUD & Board Scoping**: Supports create/update/delete for Projects, Tasks, Meetings, Members, and Team Boards (`Next board` cycles and scopes Team Overview & Workload).
3. **Spec Governance & Safe Doc Viewer**: Allows viewing `docs/` and `logs/` safely via `/api/v1/workspace/doc` (with path-traversal protection) and transitioning feature spec statuses.
4. **Dual-Budget Token Telemetry**: Tracks `input`, `output`, `cached` tokens and USD cost per command/model/tier via CLI, HTTP API, or UI modal.