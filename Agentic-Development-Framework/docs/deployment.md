# Deployment

> **Document class:** Controlled process guideline  
> **Framework:** Agentic-Development  
> **Guideline baseline:** 1.0.0  
> **Status:** Template; project-specific content requires review

<!-- SDD-VIBE-3D-DIAGRAM -->
![CI/CD & Quality Gate Pipeline](diagrams/flow-cicd-devops.svg)

## Purpose

Release execution and recovery contract.

## Agent read trigger

**MUST** read or consult this file: Before production changes or hosting configuration.

## Normative sections and rules

### 1. Targets

- **MUST** — Define environments, infrastructure, artifact version and owner.

### 2. Preflight

- **MUST** — Confirm approvals, tests, compatible configuration, migrations and restoration options.

### 3. Rollout

- **MUST** — Specify deploy method, health checks, traffic handling and abort thresholds.

### 4. Data

- **MUST** — Document safe migration sequencing, backups and forward/backward compatibility.

### 5. Post-deploy

- **MUST** — Run smoke/acceptance checks and review alerts and performance.

### 6. Recovery

- **MUST** — Define rollback/roll-forward commands, recovery owner and decision points.

### 7. Evidence

- **MUST** — Record release ID, timestamp, deployer, results and incidents.

### 8. Progressive delivery

- **SHOULD** — Use feature flags, canary or staged rollout for risky changes and respect approved change-freeze windows.

### 9. Interactive deployment guidance

- **SHOULD** — Use `.agents/skills/workflow-deployment-guider/SKILL.md` (and **Team 14 + Team 9** in multi-team mode) for step-by-step Pre-Flight, Migration/Secrets, Staged Cutover, Post-Deploy Smoke/AgentOps, and Rollback guidance—always verifying read-only readiness before any mutating deploy action.

## Evidence and change control

- **MUST** record owner, revision/date, relevant approval reference, and traceable evidence in the applicable project instantiation.
- **MUST** route changes to process rules through `docs/guideline-CHANGELOG.md` and formal baseline revision; route feature behavior through approved versioned specs and `docs/CHANGELOG.md`.
- **SHOULD** keep links to canonical artifacts instead of duplicating definitions.

## Agentic-Development enforcement

- **MUST** deploy only builds whose features are all `APPROVED` at the versions listed in `docs/spec.md` and verified in `docs/release-checklist.md`.
- **MUST** record the deployed commit, feature versions and approval references in the release record.