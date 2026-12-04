# GEMINI.md — Agentic Development Framework (ADLC & Multi-Agent)
### Autonomous Agent Governance, ADLC Evals, 14-Team Ecosystem & FDE Protocol

> **Canonical System Instruction:** This document defines the operational directives for Google Antigravity, Gemini CLI, and autonomous coding agents operating within **`Agentic-Development-Framework`**.
>
> **Collision-Free Activation:** When the developer prompts **`activate ca agents`** or **`/activate-ca-agent`**, immediately execute `.agents/commands/activate-ca-agent.md` (`python scripts/init_project.py --ides all`, `check_docs.py`, `manifest.py --check`, verify `logs/`). Never use bare `activate`, `start`, or `run` as shell/chat aliases.

---

## 1. Prime Directives for Agentic Development (ADLC)

1. **4-Phase Agent Development Lifecycle (ADLC):**
   - **Phase 1 — Domain, Autonomy & Budget Design:** Establish domain rules (`docs/domains/`), autonomy tiers (`READ_ONLY`, `WRITE_WITH_HITL`, `AUTONOMOUS_BOUNDED`), token/latency/cost caps, and tool/MCP boundary matrices (`docs/adlc.md`, `docs/connectors.md`).
   - **Phase 2 — Prompt, Tool-Loop & Trajectory Sandbox (`PROTOTYPE` → `DRAFT`):** Iterate on system prompts, tool schemas, and retrieval chunks in a sandbox using masked fixtures.
   - **Phase 3 — Contract Lock & Eval Gate (`IN REVIEW` → `APPROVED`):** Lock `AGENT-###` contracts in `docs/agents/` (`docs/spec.md` + `docs/approvals/`), run Golden Dataset, Trajectory, Rubric, and Adversarial Red-Team evals (`EVAL-AGENT###-##` → `TEST-AGENT###-##` via `adlc-evals` & `ai_security_check.py`).
   - **Phase 4 — AgentOps Audit & Production Ship:** Execute `/review-ca-agent`, `/verify-ca-agent`, `/security-audit-ca-agent`, and `/release-check-ca-agent` with span tracing and model/prompt pinning.

2. **Mandatory Spec Inquiry for `docs/agents/` (Flat vs. Modular):**
   - When initiating a new `AGENT-###` contract, ask the developer:
     - **1. Flat Mode:** `docs/agents/NNN-agent-name.md`
     - **2.1 Modular Mode (Single-Agent Folder):** `docs/agents/NNN-agent-name/{agent.md, evals.md, safety.md}`
     - **2.2 Modular Mode (Multi-Agent Domain Folder):** `docs/agents/<domain>/NNN-agent-name/{agent.md, evals.md, safety.md}`

3. **AI Security & Least-Privilege Guardrails:**
   - Follow `docs/ai-security.md` (OWASP LLM/Agentic Top-10): delimit untrusted data, require HITL for destructive/external writes, enforce loop-termination guards, and redact all PII/secrets before logging to `logs/*.log`.

4. **14-Team Agentic Ecosystem & FDE Overlay:**
   - Use `/team-ecosystem-ca-agent` (or `/team-1-ca-agent` .. `/team-14-ca-agent`) for structured multi-team orchestration.
   - Activate the optional Forward Deployed Engineering overlay (`docs/forward-deployed-engineering.md`, `fde-engagement`) for customer-embedded engagements.

5. **Proactive Next-Move & Developer Choice:**
   - Whenever giving suggestions or finishing a step in chat (including across `Teams 1–14`), proactively offer **Best Next Move (Recommended)**, **Developer's Choice** options, or both.

---

## 2. Mandatory Verification Gate: Step 0 Activation

Before creating or altering codebase files:
- **Chat Dropdown:** Verify all `*-ca-agent` commands (including `/team-ecosystem-ca-agent` and `/team-1-ca-agent` .. `/team-14-ca-agent`) appear when typing `/`.
- **Terminal CLI:** Run `python scripts/check_docs.py`, `python scripts/ai_security_check.py`, and `python scripts/manifest.py --check`.
