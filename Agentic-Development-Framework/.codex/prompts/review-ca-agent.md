---
description: "Review for scope fidelity, architecture, tests, privacy, security, accessibility and maintainability."
argument-hint: "[file(s) or git diff range]"
---

# /review-ca-agent

<!-- SDD-VIBE-3D-DIAGRAM -->
![SDD-Vibe 1-in-2 Single Workflow 3D Stack](../../docs/diagrams/3d-sdd-vibe-pipeline.svg)

**Purpose:** Review for scope fidelity, architecture, tests, privacy, security, accessibility and maintainability.

## When to run

**MUST** invoke only for a task whose intent and permissions match this command.

## Inputs

- **MUST** capture task ID, goal, guideline baseline, applicable approved spec/version, acceptance IDs and allowed files.
- **MUST** identify required tools and human approval for destructive, external or production effects.

## Procedure

1. **MUST** read `AGENTS.md` and the relevant `docs/` source of truth.
2. **MUST** inspect existing artifacts and identify missing approvals or conflicts.
3. **MUST** perform only the approved operation: Review for scope fidelity, architecture, tests, privacy, security, accessibility and maintainability.
   - **Skill Trigger:** Invoke `code-reviewer` (`.agents/skills/code-reviewer/SKILL.md`), and conditionally trigger `architecture-review` (`.agents/skills/architecture-review/SKILL.md`), `api-contract-review` (`.agents/skills/api-contract-review/SKILL.md`), and `database-migration-review` (`.agents/skills/database-migration-review/SKILL.md`) matching changed files.
4. **MUST** run applicable objective checks; never invent execution results.
5. **MUST** report changed files, actual results, deviations and next authorized action.

## Ecosystem Team Mapping (Optional JIT)
- **Step & Team:** `Step 6c` → **Team 7** (`/team-7-ca-agent`) | **Playbook:** `.agents/skills/agentic-team-ecosystem/references/03-testing-security-review-qa-ops-teams.md`
- **Best Git Reference (Rank #1):** [`alibaba/open-code-review`](https://github.com/alibaba/open-code-review) (`Tier 2`)

## Stop conditions

**MUST** stop on an unauthorized feature, baseline conflict, credential exposure, failed blocking gate, or missing approval.