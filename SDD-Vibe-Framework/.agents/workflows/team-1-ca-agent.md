---
description: "Activate Team 1 (Project & Task Manager / Kanban & Google Sheet Sync) in agentic-team-ecosystem."
argument-hint: "[task scope or FEAT-###]"
---

# /team-1-ca-agent

<!-- SDD-VIBE-3D-DIAGRAM -->
![14-Team Agentic Ecosystem 3D Topology](../../docs/diagrams/3d-agentic-ecosystem.svg)

**Purpose:** Direct 1:1 invocation of **Team 1: Project & Task Manager (Kanban / GSheet)** under Group 1 (`Step 4`, post-design Kanban & task breakdown).

## Paired Workflow Commands & Best Git Reference
- **Paired Commands:** `/task-ca-agent`, `/dashboard-ca-agent`, `/change-request-ca-agent`
- **Playbook:** `.agents/skills/agentic-team-ecosystem/references/02-discovery-design-dev-teams.md` & `06-kanban-gsheet-and-token-ops.md`
- **Best Git Reference (Rank #1 Stars Holder):** [`paperclipai/paperclip`](https://github.com/paperclipai/paperclip) (`Tier 2`)

## Procedure
1. **MUST** read `AGENTS.md`, `.agents/skills/agentic-team-ecosystem/SKILL.md`, and the Team 1 section of `02-discovery-design-dev-teams.md`.
2. **MUST** activate **only Team 1** (keep Teams 2–13 dormant unless explicitly requested) and run `python scripts/resolve_skills.py --team team-1`.
3. **MUST** sync tasks with `docs/task.md` and offer Kanban / Google Sheet CSV export after Stage A UI demo approval.
4. **MUST** surface the Rank #1 Best-Stars GitHub reference (`paperclipai/paperclip`) when suggesting external task-board tooling.

## Stop conditions
**MUST** stop on unapproved scope changes, overlapping `Allowed files` in parallel `READY` tasks, or missing `FEAT-###` references.
