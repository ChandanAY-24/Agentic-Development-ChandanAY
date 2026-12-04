# Agentic-Development Guide: ADLC vs. SDLC & Forward Deployed Engineering (FDE)

> **Principle:** *Never clash, always compose.* `Agentic-Development` supports **ADLC**, **HYBRID**, and **SDLC** (deterministic software), **ADLC** (probabilistic AI agents), **HYBRID** (both together), and an optional **FDE** (Forward Deployed Engineering) overlay—without forcing ADLC or FDE overhead onto pure SDLC projects.

<!-- SDD-VIBE-3D-DIAGRAM -->
![Agentic-Development 1-in-2 Single Workflow 3D Stack](../docs/diagrams/3d-sdd-vibe-pipeline.svg)

---

## 1. Why SDLC Alone Breaks on AI Agents (ADLC vs. SDLC)

Traditional **SDLC** assumes deterministic inputs and outputs: given input `X`, function `f(X)` must always return `Y`. **AI Agents** (LLMs + tools/MCP + memory + retrieval) are **probabilistic**:
- The same user prompt can take different tool-call trajectories.
- Failure modes include **hallucination**, **tool misuse**, **prompt injection**, **infinite tool loops**, **context overflow**, and **cost/latency spikes**—none of which are caught by standard unit tests alone.

| Dimension | SDLC (Deterministic Software) | ADLC (Agentic / Probabilistic AI) | Hybrid (AI-Native App) |
|---|---|---|---|
| **Contract Template** | `FEAT-###` (`docs/features/FEATURE-TEMPLATE.md`) | `AGENT-###` (`.agents/templates/AGENT-SPEC-TEMPLATE.md`) | Both (`FEAT-###` + `AGENT-###`) |
| **Phase 2 Sandbox** | Frontend Sensory Demo (`:3000`) | Prompt, Tool-Loop & Trajectory Sandbox | UI Demo + Agent Sandbox |
| **Phase 3 Gate** | Red-Green-Refactor TDD (`AC-*` → `TEST-*`) | Golden Dataset, Trajectory, Rubric & Red-Team Evals (`EVAL-*`) | TDD for app + Evals for agents |
| **Operations** | Structured logs, metrics, CI/CD | Span traces, model/prompt pinning, drift, HITL queue | Unified App + AgentOps |

---

## 2. How the Agent Development Lifecycle (ADLC) Works Properly

1. **Classify Track in `/plan-ca-agent`:** Mark the project or feature `ADLC` or `HYBRID` (`docs/adlc.md`).
2. **Define Autonomy & Budgets First:** Specify what the agent may do autonomously (`READ_ONLY`) vs. what requires **Human-in-the-Loop (HITL)** confirmation (`WRITE / EXTERNAL`), plus max turns, p95 latency, and token/cost caps.
3. **Trajectory & Prompt Sandbox (`PROTOTYPE`):** Iterate on system prompts, tool descriptions, and retrieval chunks using masked fixtures.
4. **Lock `AGENT-###` Contract (`APPROVED`):** Freeze the prompt contract, least-privilege tool/MCP matrix, guardrails, and `EVAL-AGENT###-##` thresholds.
5. **Run the Eval Gate (`/testing-ca-agent` + `adlc-evals`):**
   - **Golden Datasets:** Held-out test cases separate from few-shot examples.
   - **Trajectory Evals:** Tool selection, argument validity, and loop prevention.
   - **Rubric & Groundedness:** Calibrated `pass@k` and faithfulness thresholds.
   - **Adversarial Red-Team:** Prompt-injection, PII exfiltration, and unauthorized tool-call resistance.
6. **Verify & Operate (`/verify-ca-agent` + AgentOps):** Verify real metrics in `logs/test.log`, pin model/prompt versions, and feed production edge cases back into the golden dataset.

---

## 3. How Forward Deployed Engineering (FDE) Works Properly

**Forward Deployed Engineering (FDE)** embeds engineers directly with a customer to bridge a core product/platform and messy real-world environments (legacy ERPs, air-gapped VPCs, custom compliance). Done poorly, FDE creates unmaintainable one-off "snowflakes." Done properly in `Agentic-Development` (`docs/forward-deployed-engineering.md` + `fde-engagement`), it follows a strict **4-Stage Field-to-Core Loop**:

```text
[F1: Customer Immersion & KPIs] -> [F2: Rapid Field Sandbox] -> [F3: Customer Hardening] -> [F4: Field-to-Core Upstreaming & Handoff]
```

1. **Stage F1 — Customer Immersion & KPI Lock:** Shadow operators, map legacy systems and network/compliance constraints (VPC, on-prem, air-gapped), and lock 1–3 measurable business KPIs (`KPI-FDE###-##`) using `.agents/templates/FDE-ENGAGEMENT-TEMPLATE.md`.
2. **Stage F2 — Rapid Field Sandbox:** Deliver a working vertical slice quickly using masked/representative customer data—never leaking raw customer PII into shared/core repos.
3. **Stage F3 — Customer-Environment Hardening:** Integrate customer SSO (SAML/OIDC), RBAC, private endpoints/air-gap bundles, legacy connector circuit-breakers, and full `SDLC` TDD / `ADLC` Eval gates.
4. **Stage F4 — Field-to-Core Productization & Handoff (`/handoff-ca-agent`):**
   - **Anti-Snowflake Triage:** Classify every field-built component as either a **Core Candidate** (queued upstream via `CR-###` in `docs/change-control.md`) or a **Customer-Only Adapter** (cleanly isolated behind config).
   - Deliver `docs/runbook.md`, `docs/handoff.md`, and verified KPI evidence.

---

## 4. Zero-Clash Command & Skill Mapping

All `17` existing `/-ca-agent` commands remain unchanged and composable:

| Command | SDLC Behavior | ADLC Addition | FDE Overlay Addition |
|---|---|---|---|
| `/plan-ca-agent` | `FEAT-###` + HLD/LLD | Track = `ADLC`/`HYBRID`, `AGENT-###`, `docs/adlc.md` | `FDE: Yes`, `FDE-###`, `KPI-FDE###-##` |
| `/testing-ca-agent` | Unit / Integration / E2E | `adlc-evals` (Golden, Trajectory, Rubric, Red-Team) | Customer-sandbox & connector tests |
| `/verify-ca-agent` | `AC-FEAT###-##` pass/fail | `EVAL-AGENT###-##` (`pass@k`, latency, cost) | `KPI-FDE###-##` & hardening checklist |
| `/handoff-ca-agent` | Solo ↔ Team `docs/handoff.md` | Model/prompt version & AgentOps state | `fde-engagement` runbook + `CR-###` triage |