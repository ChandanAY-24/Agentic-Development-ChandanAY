---
description: "Create a task linked to an approved spec version with clear file ownership, tests and Definition of Done."
argument-hint: "[FEAT-### version and task summary]"
---

# /task-ca-agent

<!-- SDD-VIBE-3D-DIAGRAM -->
![Feature Spec Lifecycle & Change Control](../../docs/diagrams/flow-feature-lifecycle.svg)

**Purpose:** Create a task linked to an approved spec version with clear file ownership, tests and Definition of Done.

## When to run

**MUST** invoke only for a task whose intent and permissions match this command.

## Inputs

- **MUST** capture task ID, goal, guideline baseline, applicable approved spec/version, acceptance IDs, `Mode` (`solo | team`), `Owner`, `Branch`, `Depends on`, and `Allowed files`.
- **MUST** enforce non-overlapping `Allowed files` across parallel `READY` tasks when `Mode` is `team` (and serialize shared migrations/configs via `Depends on`).
- **MUST** identify required tools and human approval for destructive, external or production effects.

## Procedure

1. **MUST** read `AGENTS.md` and the relevant `docs/` source of truth.
2. **MUST** inspect existing artifacts and identify missing approvals or conflicts.
3. **MUST** perform only the approved operation: Create a task linked to an approved spec version with clear file ownership, tests and Definition of Done.
   - **Skill Trigger:** Invoke `task-planner` (`.agents/skills/task-planner/SKILL.md`) and `spec-validator` (`.agents/skills/spec-validator/SKILL.md`).
4. **MUST** run applicable objective checks; never invent execution results.
5. **MUST** report changed files, actual results, deviations and next authorized action.

## Ecosystem Team Mapping (Optional JIT)
- **Step & Team:** `Step 4` → **Team 1** (`/team-1-ca-agent`) | **Playbook:** `.agents/skills/agentic-team-ecosystem/references/06-kanban-gsheet-and-token-ops.md`
- **Best Git Reference (Rank #1):** [`paperclipai/paperclip`](https://github.com/paperclipai/paperclip) (`Tier 2`)

## Stop conditions

**MUST** stop on an unauthorized feature, baseline conflict, credential exposure, failed blocking gate, or missing approval.