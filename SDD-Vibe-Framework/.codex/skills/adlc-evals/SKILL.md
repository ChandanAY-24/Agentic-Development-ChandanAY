---
name: adlc-evals
description: "Execute ADLC golden dataset, trajectory/tool-call, LLM-as-judge rubric, and adversarial red-team evaluations for probabilistic AI agents."
---

# Skill: adlc-evals

<!-- SDD-VIBE-3D-DIAGRAM -->
![SDD-Vibe 1-in-2 Single Workflow 3D Stack](../../../docs/diagrams/3d-sdd-vibe-pipeline.svg)

**Purpose:** Verify probabilistic, tool-using AI agents against `APPROVED` `AGENT-###` behavioral contracts without clashing with deterministic `SDLC` TDD suites.

## Trigger

- **MUST** invoke on `ADLC` or `HYBRID` tracks when prototyping, locking, testing, or verifying an agentic workflow (`/testing-ca-agent`, `/verify-ca-agent`, or `/release-check-ca-agent`).
- Skip on pure deterministic `SDLC` features.

## Inputs

- **MUST** read `AGENTS.md`, `docs/adlc.md`, `docs/code-testing.md`, and the target `AGENT-###` spec (from `.agents/templates/AGENT-SPEC-TEMPLATE.md`).

## Workflow

1. **Dataset & Leakage Check:**
   - Confirm the golden eval dataset is isolated from few-shot prompt examples and covers happy paths, edge cases, and negative/refusal cases.
2. **Tool & Schema Validation (Deterministic Layer):**
   - Verify tool/MCP definitions, argument schemas, and least-privilege read/write classifications match the `AGENT-###` contract.
3. **Trajectory & Rubric Evaluation (Probabilistic Layer):**
   - Run multi-turn trajectory evals (tool selection, argument accuracy, step budget, loop prevention) and LLM-as-a-judge / rubric scoring across multiple runs (`pass@k` / variance band).
4. **Adversarial Red-Team & Guardrail Gate:**
   - Test prompt injection, PII/secret exfiltration, and unauthorized tool invocation without HITL approval.
5. **Cost, Latency & Evidence Logging:**
   - Record real p95 latency, token cost, pass rates, and failure slices in `logs/test.log` (secrets/PII redacted).

## Restrictions

- **MUST NOT** cherry-pick passing eval examples or relax failing safety/injection thresholds to force a pass.
- **MUST NOT** claim 100% deterministic fidelity for probabilistic outputs; always report sample size and variance.
- **MUST NOT** alter `APPROVED` `AGENT-###` prompts or tool schemas without versioned change control.
