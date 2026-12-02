---
description: "Produce/execute tests derived from approved criteria before implementation; verify red then green."
argument-hint: "[AC-FEAT###-## or FEAT-###]"
---

# /tdd-ca-agent

<!-- SDD-VIBE-3D-DIAGRAM -->
![3D Isometric Testing Pyramid & AC Traceability](../../docs/diagrams/3d-testing-pyramid.svg)

**Purpose:** Produce/execute tests derived from approved criteria before implementation; verify red then green.

## When to run

**MUST** invoke only for a task whose intent and permissions match this command.

## Inputs

- **MUST** capture task ID, goal, guideline baseline, applicable approved spec/version, acceptance IDs and allowed files.
- **MUST** identify required tools and human approval for destructive, external or production effects.

## Procedure

1. **MUST** read `AGENTS.md` and the relevant `docs/` source of truth.
2. **MUST** inspect existing artifacts and identify missing approvals or conflicts.
3. **MUST** perform only the approved operation: Produce/execute tests derived from approved criteria before implementation; verify red then green.
   - **Skill Trigger:** Invoke `spec-validator` (`.agents/skills/spec-validator/SKILL.md`) to confirm `APPROVED` spec status, then `tdd-enforcer` (`.agents/skills/tdd-enforcer/SKILL.md`) to enforce the Red-Green-Refactor cycle.
4. **MUST** run applicable objective checks; never invent execution results.
5. **MUST** report changed files, actual results, deviations and next authorized action.

## Ecosystem Team Mapping (Optional JIT)
- **Step & Teams:** `Step 5` → **Team 4** (`/team-4-ca-agent`) + **Team 5** (`/team-5-ca-agent`) | **Playbook:** `.agents/skills/agentic-team-ecosystem/references/02-discovery-design-dev-teams.md`
- **Best Git Reference (Rank #1):** [`mattpocock/skills`](https://github.com/mattpocock/skills) (`Tier 2`)

## Stop conditions

**MUST** stop on an unauthorized feature, baseline conflict, credential exposure, failed blocking gate, or missing approval.