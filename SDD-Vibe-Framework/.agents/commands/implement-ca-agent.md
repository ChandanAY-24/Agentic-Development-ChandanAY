---
description: "Implement only explicitly approved task behavior; in SDD require test-first red-green-refactor evidence."
argument-hint: "[TASK-### and FEAT-### version]"
---

# /implement-ca-agent

<!-- SDD-VIBE-3D-DIAGRAM -->
![SDD-Vibe 1-in-2 Single Workflow 3D Stack](../../docs/diagrams/3d-sdd-vibe-pipeline.svg)

**Purpose:** Implement only explicitly approved task behavior; in SDD require test-first red-green-refactor evidence.

## When to run

**MUST** invoke only for a task whose intent and permissions match this command.

## Inputs

- **MUST** capture task ID, goal, guideline baseline, applicable approved spec/version, acceptance IDs and allowed files.
- **MUST** identify required tools and human approval for destructive, external or production effects.

## Procedure

1. **MUST** read `AGENTS.md` and the relevant `docs/` source of truth.
2. **MUST** inspect existing artifacts and identify missing approvals or conflicts.
3. **MUST** perform only the approved operation: Implement only explicitly approved task behavior; in SDD require test-first red-green-refactor evidence.
   - **Skill Trigger:** Invoke `tdd-enforcer` (`.agents/skills/tdd-enforcer/SKILL.md`); also trigger `api-contract-review` (`.agents/skills/api-contract-review/SKILL.md`) on API changes, `database-migration-review` (`.agents/skills/database-migration-review/SKILL.md`) on schema/migration changes, and `ui-fidelity-review` (`.agents/skills/ui-fidelity-review/SKILL.md`) on UI changes.
4. **MUST** run applicable objective checks; never invent execution results.
5. **MUST** report changed files, actual results, deviations and next authorized action.

## Ecosystem Team Mapping (Optional JIT)
- **Step & Team:** `Step 5` → **Team 4** (`/team-4-ca-agent`) | **Playbook:** `.agents/skills/agentic-team-ecosystem/references/02-discovery-design-dev-teams.md`
- **Best Git Reference (Rank #1):** [`upstash/context7`](https://github.com/upstash/context7) (`Tier 1`) & [`anthropics/skills`](https://github.com/anthropics/skills) (`Tier 1`)

## Stop conditions

**MUST** stop on an unauthorized feature, baseline conflict, credential exposure, failed blocking gate, or missing approval.