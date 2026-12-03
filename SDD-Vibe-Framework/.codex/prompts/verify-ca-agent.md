---
description: "Compare actual results to approved acceptance criteria and record deviations without claiming guaranteed 100% fidelity."
argument-hint: "[FEAT-### version or TASK-###]"
---

# /verify-ca-agent

<!-- SDD-VIBE-3D-DIAGRAM -->
![3D Isometric Testing Pyramid & AC Traceability](../../docs/diagrams/3d-testing-pyramid.svg)

**Purpose:** Compare actual results to approved acceptance criteria and record deviations without claiming guaranteed 100% fidelity.

## When to run

**MUST** invoke only for a task whose intent and permissions match this command.

## Inputs

- **MUST** capture task ID, goal, guideline baseline, applicable approved spec/version, acceptance IDs and allowed files.
- **MUST** identify required tools and human approval for destructive, external or production effects.

## Procedure

1. **MUST** read `AGENTS.md` and the relevant `docs/` source of truth.
2. **MUST** inspect existing artifacts and identify missing approvals or conflicts.
3. **MUST** perform only the approved operation: Compare actual results to approved acceptance criteria and record deviations without claiming guaranteed 100% fidelity.
   - **Skill Trigger:** Invoke `spec-validator` (`.agents/skills/spec-validator/SKILL.md`), `accessibility-auditor` (`.agents/skills/accessibility-auditor/SKILL.md`), `performance-profiler` (`.agents/skills/performance-profiler/SKILL.md`), and `documentation-sync` (`.agents/skills/documentation-sync/SKILL.md`).
   - For `ADLC` / `HYBRID`: invoke `adlc-evals` (`.agents/skills/adlc-evals/SKILL.md`) and `ml-evaluation` (`.agents/skills/ml-evaluation/SKILL.md`) to verify probabilistic eval thresholds (`EVAL-AGENT###-##`, `pass@k`, groundedness, p95 latency, token cost) against the `APPROVED` `AGENT-###` contract.
   - For `FDE` engagements: verify customer KPI targets (`KPI-FDE###-##`) and environment-hardening checklist items (`FDE-###`).
4. **MUST** run applicable objective checks; never invent execution results.
5. **MUST** report changed files, actual results, deviations and next authorized action.

## Ecosystem Team Mapping (Optional JIT)
- **Step & Team:** `Step 6d` → **Team 8** (`/team-8-ca-agent`) | **Playbook:** `.agents/skills/agentic-team-ecosystem/references/03-testing-security-review-qa-ops-teams.md`
- **Best Git Reference (Rank #1):** [`microsoft/playwright`](https://github.com/microsoft/playwright) (`Tier 1`)

## Stop conditions

**MUST** stop on an unauthorized feature, baseline conflict, credential exposure, failed blocking gate, or missing approval.