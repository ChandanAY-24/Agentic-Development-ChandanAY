---
description: "Verify artifact, test results, authorizations, rollback and observability before release."
argument-hint: "[release version, e.g. v1.0.0]"
---

# /release-check-ca-agent

<!-- SDD-VIBE-3D-DIAGRAM -->
![CI/CD & Quality Gate Pipeline](../../docs/diagrams/flow-cicd-devops.svg)

**Purpose:** Verify artifact, test results, authorizations, rollback and observability before release.

## When to run

**MUST** invoke only for a task whose intent and permissions match this command.

## Inputs

- **MUST** capture task ID, goal, guideline baseline, applicable approved spec/version, acceptance IDs and allowed files.
- **MUST** identify required tools and human approval for destructive, external or production effects.

## Procedure

1. **MUST** read `AGENTS.md` and the relevant `docs/` source of truth.
2. **MUST** inspect existing artifacts and identify missing approvals or conflicts.
3. **MUST** perform only the approved operation: Verify artifact, test results, authorizations, rollback and observability before release.
   - **Skill Trigger:** Invoke `release-validator` (`.agents/skills/release-validator/SKILL.md`) and `documentation-sync` (`.agents/skills/documentation-sync/SKILL.md`).
   - **SHOULD** invoke `.agents/skills/workflow-deployment-guider/SKILL.md` for step-by-step Pre-Flight, Migration/Secrets, Cutover, Smoke/AgentOps, and Rollback guidance.
4. **MUST** run applicable objective checks; never invent execution results.
5. **MUST** report changed files, actual results, deviations and next authorized action.

## Ecosystem Team Mapping (Optional JIT)
- **Step & Teams:** `Step 8` → **Team 9** (`/team-9-ca-agent`) + **Team 14** (`/team-14-ca-agent`) | **Playbook:** `.agents/skills/agentic-team-ecosystem/references/08-production-security-geo-checklist.md`
- **Best Git Reference (Rank #1):** [`aquasecurity/trivy`](https://github.com/aquasecurity/trivy) (`Tier 1`)

## Stop conditions

**MUST** stop on an unauthorized feature, baseline conflict, credential exposure, failed blocking gate, or missing approval.