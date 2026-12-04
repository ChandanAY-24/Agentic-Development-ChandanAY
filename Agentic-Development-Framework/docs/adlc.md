# Agent Development Lifecycle (ADLC)

> **Document class:** Controlled process guideline  
> **Framework:** Agentic-Development  
> **Guideline baseline:** 1.0.0  
> **Status:** Active Standard

<!-- SDD-VIBE-3D-DIAGRAM -->
![SDD-Vibe 1-in-2 Single Workflow 3D Stack](diagrams/3d-sdd-vibe-pipeline.svg)

## Purpose

Govern the end-to-end **Agent Development Lifecycle (ADLC)** for probabilistic, tool-using, and multi-agent AI systems—coexisting cleanly with deterministic **SDLC** without clashes or rigid overhead.

## Agent read trigger

**MUST** read or consult this file: Whenever a project or feature uses the `ADLC` or `HYBRID` lifecycle track (LLM agents, RAG pipelines, MCP/tool-calling loops, or multi-agent orchestration). Skip for pure deterministic `SDLC` features.

---

## 1. Zero-Clash Composable Track Model (`SDLC` | `ADLC` | `HYBRID`)

SDD-Vibe never forces ADLC rules onto deterministic CRUD/UI features, and never forces web-UI `:3000` assumptions onto headless agentic systems:

| Track | When to Use | Phase 2 Sandbox | Phase 3 Lock & Verification | Operations |
|---|---|---|---|---|
| **SDLC** | Deterministic UI, APIs, DB, auth | Frontend Sensory Demo (`:3000`) | `APPROVED FEAT-###` + Red-Green-Refactor TDD | Logs, metrics, CI/CD |
| **ADLC** | Agents, RAG, tool loops, multi-agent | Prompt, Tool-Loop & Trajectory Sandbox | `APPROVED AGENT-###` + Golden/Rubric/Red-Team Evals | AgentOps traces, drift, HITL |
| **HYBRID** | AI-native apps (UI + DB + Agents) | UI Demo + Agent Trajectory Sandbox | `FEAT-###` (TDD) + `AGENT-###` (Eval Gate) | Unified App + AgentOps |

> **Flexibility Rule:** Teams choose `SDLC`, `ADLC`, or `HYBRID` per project or per feature. Both tracks share `docs/constitution.md`, `docs/rules.md`, `logs/`, and `docs/approvals/` without duplicating governance.

---

## 2. Normative ADLC Phases (0–4)

### Phase 0–1: Domain, Failure-Mode & Boundary Discovery
- **MUST** classify the track (`ADLC` or `HYBRID`) during `/plan-ca-agent`.
- **MUST** define agent autonomy boundaries: what the agent **may** do autonomously (read-only/reversible) vs. what **requires** Human-in-the-Loop (HITL) confirmation (destructive, external, financial, or production-mutating actions).
- **MUST** establish token, cost, and p95 latency budgets before prompting or model selection.

### Phase 2: Prompt, Tool-Loop & Trajectory Sandbox (`PROTOTYPE` → `DRAFT`)
- **MUST** prototype prompts, tool/MCP schemas, and multi-step trajectories in a controlled sandbox using non-production or masked fixtures.
- **SHOULD** iterate rapidly on prompt structure, tool descriptions, and retrieval chunks before locking `AGENT-###` contracts.

### Phase 3: Agent Behavioral Contract Lock & Eval Gate (`APPROVED`)
- **MUST** lock an `AGENT-###` specification (using `.agents/templates/AGENT-SPEC-TEMPLATE.md`) covering:
  1. **System Prompt & Persona Contract** (immutable policy instructions vs. runtime context).
  2. **Tool / MCP Least-Privilege Matrix** (explicit allowed tools, argument schemas, and HITL gates).
  3. **Memory & Context Budget** (max context window, compaction rules, max tool-loop turns).
  4. **Guardrails & Safe-Fail Fallbacks** (prompt-injection defense, PII redaction, deterministic fallback model/response).
  5. **Eval Thresholds (`EVAL-AGENT###-##`)** mapped to golden datasets and rubrics.
- **MUST** pass the **ADLC Eval Gate** (via `adlc-evals` skill / `/testing-ca-agent`) before release—never rely solely on ad-hoc "vibe checks" for production agents.

### Phase 4: AgentOps, Model Pinning & Continuous Evals
- **MUST** pin model IDs, prompt versions, and tool schemas; any change to an `APPROVED` system prompt or tool schema requires versioned tracking.
- **MUST** capture span-level telemetry (prompt version, model ID, tool calls, token cost, latency, failure reason) with secrets/PII redacted (see `docs/observability.md`).
- **MUST** route low-confidence or high-risk trajectories to an HITL review queue and feed production edge cases back into the golden eval dataset.

---

## Evidence and change control

- **MUST** record owner, revision/date, relevant approval reference, and traceable evidence in the applicable project instantiation.
- **MUST** route changes to process rules through `docs/guideline-CHANGELOG.md` and formal baseline revision; route agent behavioral changes through versioned `AGENT-###` specs and `docs/CHANGELOG.md`.
- **SHOULD** keep links to canonical artifacts instead of duplicating definitions.

## Agentic-Development enforcement

- **MUST** verify `AGENT-###` status is `APPROVED` before promoting an agentic workflow to production.
- **MUST** reject eval reports that cherry-pick passing examples, hide variance/failure slices, or omit real command/runner logs in `logs/test.log`.
