---
description: "Analyze scope, requirements, dependencies and risks; propose a bounded plan; obtain approval before production implementation."
argument-hint: "[goal or TASK-###]"
---

# /plan-ca-agent

<!-- SDD-VIBE-3D-DIAGRAM -->
![Feature Spec Lifecycle & Change Control](../../docs/diagrams/flow-feature-lifecycle.svg)

**Purpose:** Analyze scope, requirements, dependencies and risks; propose a bounded plan; obtain approval before production implementation.

## When to run

**MUST** invoke only for a task whose intent and permissions match this command.

## Inputs

- **MUST** capture task ID, goal, guideline baseline, applicable approved spec/version, acceptance IDs and allowed files.
- **MUST** identify required tools and human approval for destructive, external or production effects.

## Procedure

1. **MUST** read `AGENTS.md` and the relevant `docs/` source of truth.
2. **MUST** inspect existing artifacts and identify missing approvals or conflicts.
3. **MUST** perform only the approved operation: Analyze scope, requirements, dependencies and risks; propose a bounded plan; obtain approval before production implementation.
4. **MUST** execute the **Post-Planning `docs/*.md` Handoff** once planning docs are written:
   - Enforce the `NNN-` numeric prefix on **both** Flat (`docs/features/NNN-name.md`) and Modular (`docs/features/NNN-name/{feature,acceptance,test-plan}.md`) feature specs, whichever format the developer chooses.
   - Register new docs in `docs/INDEX.md`, index features in `docs/spec.md`, break down tasks in `docs/task.md`, and checkpoint **Global Verified State + Architecture & Domain Lane** in `docs/memory.md`.
   - Run `python scripts/check_docs.py` and `python scripts/manifest.py generate` / `--check` (`0` errors required).
5. **MUST** run applicable objective checks; never invent execution results.
6. **MUST** report changed files, actual results, deviations and next authorized action.

## Stop conditions

**MUST** stop on an unauthorized feature, baseline conflict, credential exposure, failed blocking gate, or missing approval.