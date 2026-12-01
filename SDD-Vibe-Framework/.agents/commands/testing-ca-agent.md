---
description: "Choose relevant test suite, seek approval for disruptive runs, execute and report real results."
argument-hint: "[test path, suite or AC ID]"
---

# /testing-ca-agent

<!-- SDD-VIBE-3D-DIAGRAM -->
![3D Isometric Testing Pyramid & AC Traceability](../../docs/diagrams/3d-testing-pyramid.svg)

**Purpose:** Choose relevant test suite, seek approval for disruptive runs, execute and report real results.

## When to run

**MUST** invoke only for a task whose intent and permissions match this command.

## Inputs

- **MUST** capture task ID, goal, guideline baseline, applicable approved spec/version, acceptance IDs and allowed files.
- **MUST** identify required tools and human approval for destructive, external or production effects.

## Procedure

1. **MUST** read `AGENTS.md` and the relevant `docs/` source of truth.
2. **MUST** inspect existing artifacts and identify missing approvals or conflicts.
3. **MUST** perform only the approved operation: Choose relevant test suite, seek approval for disruptive runs, execute and report real results.
   - For `SDLC` / `HYBRID`: run deterministic unit, integration, contract, and E2E suites.
   - For `ADLC` / `HYBRID`: invoke `adlc-evals` (`.agents/skills/adlc-evals/SKILL.md`) to run golden dataset, trajectory/tool-call, rubric, and adversarial red-team evals, logging real metrics and variance to `logs/test.log`.
4. **MUST** run applicable objective checks; never invent execution results.
5. **MUST** report changed files, actual results, deviations and next authorized action.

## Stop conditions

**MUST** stop on an unauthorized feature, baseline conflict, credential exposure, failed blocking gate, or missing approval.