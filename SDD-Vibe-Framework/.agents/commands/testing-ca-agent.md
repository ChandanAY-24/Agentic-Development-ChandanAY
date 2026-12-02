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
   - For `SDLC` / `HYBRID`: invoke `tdd-enforcer` (`.agents/skills/tdd-enforcer/SKILL.md`) and run deterministic unit, integration, contract, and E2E suites (plus `performance-profiler` `.agents/skills/performance-profiler/SKILL.md` when NFR latency/bundle budgets apply).
   - For `ADLC` / `HYBRID`: invoke `adlc-evals` (`.agents/skills/adlc-evals/SKILL.md`) and `ml-evaluation` (`.agents/skills/ml-evaluation/SKILL.md`) when ML/LLM/CV components are present, logging real metrics and variance to `logs/test.log`.
4. **MUST** run applicable objective checks; never invent execution results.
5. **MUST** report changed files, actual results, deviations and next authorized action.

## Ecosystem Team Mapping (Optional JIT)
- **Step & Team:** `Step 6a` → **Team 5** (`/team-5-ca-agent`) | **Playbook:** `.agents/skills/agentic-team-ecosystem/references/03-testing-security-review-qa-ops-teams.md`
- **Best Git Reference (Rank #1):** [`microsoft/playwright`](https://github.com/microsoft/playwright) (`Tier 1`)

## Stop conditions

**MUST** stop on an unauthorized feature, baseline conflict, credential exposure, failed blocking gate, or missing approval.