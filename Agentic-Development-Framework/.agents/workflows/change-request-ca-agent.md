---
description: "Create CR, impact assessment and versioned approval path without coding."
argument-hint: "[FEAT-### and proposed change summary]"
---

# /change-request-ca-agent

<!-- SDD-VIBE-3D-DIAGRAM -->
![Feature Spec Lifecycle & Change Control](../../docs/diagrams/flow-feature-lifecycle.svg)

**Purpose:** Create CR, impact assessment and versioned approval path without coding.

## When to run

**MUST** invoke only for a task whose intent and permissions match this command.

## Inputs

- **MUST** capture task ID, goal, guideline baseline, applicable approved spec/version, acceptance IDs and allowed files.
- **MUST** identify required tools and human approval for destructive, external or production effects.

## Procedure

1. **MUST** read `AGENTS.md` and the relevant `docs/` source of truth.
2. **MUST** inspect existing artifacts and identify missing approvals or conflicts.
3. **MUST** perform only the approved operation: Create CR, impact assessment and versioned approval path without coding.
   - **Skill Trigger:** Invoke `spec-validator` (`.agents/skills/spec-validator/SKILL.md`), `architecture-review` (`.agents/skills/architecture-review/SKILL.md`), and `documentation-sync` (`.agents/skills/documentation-sync/SKILL.md`).
4. **MUST** run applicable objective checks; never invent execution results.
5. **MUST** report changed files, actual results, deviations and next authorized action.

## Ecosystem Team Mapping (Optional JIT)
- **Step & Teams:** `Cross-Step CR` → **Team 1** (`/team-1-ca-agent`) + **Team 2** (`/team-2-ca-agent`) | **Playbook:** `.agents/skills/agentic-team-ecosystem/references/02-discovery-design-dev-teams.md`
- **Best Git Reference (Rank #1):** [`backnotprop/plannotator`](https://github.com/backnotprop/plannotator) (`Tier 2`)

## Stop conditions

**MUST** stop on an unauthorized feature, baseline conflict, credential exposure, failed blocking gate, or missing approval.