---
description: "Summarize verified state, docs, test evidence, blockers and next authorized tasks."
argument-hint: "[recipient and scope]"
---

# /handoff-ca-agent

<!-- SDD-VIBE-3D-DIAGRAM -->
![SDD-Vibe 1-in-2 Single Workflow 3D Stack](../../docs/diagrams/3d-sdd-vibe-pipeline.svg)

**Purpose:** Summarize verified state, docs, test evidence, blockers and next authorized tasks, and serve as the canonical **Solo ↔ Team transition gate** at any `TASK-###` or `FEAT-###` boundary.

## When to run

**MUST** invoke only for a task whose intent and permissions match this command.

## Inputs

- **MUST** capture task ID, goal, guideline baseline, applicable approved spec/version, acceptance IDs and allowed files.
- **MUST** identify required tools and human approval for destructive, external or production effects.

## Procedure

1. **MUST** read `AGENTS.md`, `docs/memory.md`, and the relevant `docs/` source of truth.
2. **MUST** inspect existing artifacts and identify missing approvals or conflicts.
3. **MUST** perform only the approved operation: Summarize verified state, docs, test evidence, blockers and next authorized tasks.
4. **MUST** update `docs/memory.md` (Global Verified State and relevant Related-Agent Memory Lane with a compact Memory Delta) and `docs/handoff.md`.
   - When the `FDE` overlay is active, also invoke `fde-engagement` (`.agents/skills/fde-engagement/SKILL.md`) to complete the customer `docs/runbook.md`, verify `KPI-FDE###-##`, and triage field-built components into `Core Candidate` (`CR-###`) vs. `Customer-Only Adapter`.
5. **MUST** run applicable objective checks; never invent execution results.
6. **MUST** report changed files, actual results, deviations and next authorized action.

## Ecosystem Team Mapping (Optional JIT)
- **Step & Teams:** `Step 7 / Gate` → **Team 11** (`/team-11-ca-agent`) + **Team 14** (`/team-14-ca-agent`) | **Playbook:** `.agents/skills/agentic-team-ecosystem/references/04-docs-business-marketing-teams.md`
- **Best Git Reference (Rank #1):** [`cathrynlavery/diagram-design`](https://github.com/cathrynlavery/diagram-design) (`Tier 3`)

## Stop conditions

**MUST** stop on an unauthorized feature, baseline conflict, credential exposure, failed blocking gate, or missing approval.