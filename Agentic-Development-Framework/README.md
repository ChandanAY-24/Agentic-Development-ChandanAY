# Agentic Development Framework
### Autonomous AI Agents, ADLC Evals, 14-Team Ecosystem, FDE & AI Security

> **Part of [`Agentic-SDD-Vibe`](../README.md)** — Standalone, copy-ready framework for probabilistic AI agents, multi-agent orchestration, LLM fine-tuning, ML/DL evaluation, and Forward Deployed Engineering (ADLC). For deterministic web/SaaS/API software (SDLC + TDD), use [`SDD-Vibe-Framework/`](../SDD-Vibe-Framework/README.md). Both compose cleanly for `HYBRID` AI-native applications.

---

## Core Capabilities

1. **4-Phase Agent Development Lifecycle (`docs/adlc.md`):**
   - **Phase 1:** Domain synthesis, autonomy tiers (`READ_ONLY`, `WRITE_WITH_HITL`, `AUTONOMOUS_BOUNDED`), token/latency/cost budgets, and tool/MCP matrices.
   - **Phase 2:** Prompt, tool-loop & trajectory sandbox (`PROTOTYPE` → `DRAFT`) with masked fixtures.
   - **Phase 3:** Locked `AGENT-###` contracts in `docs/agents/` (`IN REVIEW` → `APPROVED` in `docs/approvals/`) + Golden, Trajectory, Rubric, and Adversarial Red-Team eval gates (`EVAL-AGENT###-##` → `TEST-AGENT###-##`).
   - **Phase 4:** AgentOps span tracing, model/prompt pinning, drift monitoring, and release gates.
2. **14-Team Agentic Ecosystem (`/team-ecosystem-ca-agent`, `/team-1-ca-agent` .. `/team-14-ca-agent`):**
   - Full multi-team orchestration skill (`agentic-team-ecosystem`) with Kanban/Google Sheets/token-ops playbooks.
3. **AI Security & Guardrails (`docs/ai-security.md`, `scripts/ai_security_check.py`):**
   - OWASP LLM & Agentic Top-10 checks, prompt-injection defense, HITL gates, and PII redaction.
4. **ML / LLM Fine-Tuning & FDE (`docs/llm-fine-tuning.md`, `docs/feature-engineering.md`, `docs/forward-deployed-engineering.md`):**
   - `SFT`/`LoRA`/`QLoRA`/`DPO`/`RLHF` specs, leakage/drift guards, and Field-to-Core FDE engagement templates.
5. **Project Dashboard (`project-dashboard/`):**
   - Live workspace scanner tracking `docs/agents/`, `docs/adlc.md`, `docs/approvals/`, `docs/task.md`, `logs/`, and `.git/`.

---

## Quick Start

```bash
# 1. Sync IDE adapters (.agents/ -> Claude, Codex, Cursor, Copilot, Windsurf)
python scripts/sync_ide_adapters.py --ides all

# 2. Validate docs, agent contracts & AI security
python scripts/check_docs.py
python scripts/ai_security_check.py

# 3. Run framework tests
node tests/test_framework_scripts.js

# 4. Launch Project Dashboard
node scripts/run_dashboard.js
```

---

## Guides (`guides/`)

- **[Agentic-Development-Activation-Guide.md](guides/Agentic-Development-Activation-Guide.md)** — Zero-conflict bootstrap (`activate ca agents` / `/activate-ca-agent`) for all 32 slash commands, 21 skills, and 6+ IDE adapters.
- **[Agentic-Development-ADLC-vs-SDLC-and-FDE-Guide.md](guides/Agentic-Development-ADLC-vs-SDLC-and-FDE-Guide.md)** — Dual-track guide for ADLC vs. SDLC vs. Hybrid and Forward Deployed Engineering (FDE).
- **[Agentic-Development-Team-Based-Guide.md](guides/Agentic-Development-Team-Based-Guide.md)** — Operational playbook for the 4-Group / 14-Team `agentic-team-ecosystem`.
- **[Agentic-Development-External-Skills-Guide.md](guides/Agentic-Development-External-Skills-Guide.md)** — External skills & MCP registry with Rank #1 selection criteria and 5-Point Security Vetting.
- **[Agentic-Development-Solo-Team-Guide.md](guides/Agentic-Development-Solo-Team-Guide.md)** — Solo ↔ Team scaling via `APPROVED AGENT-### / FEAT-###` → `TASK-###`.
- **[Agentic-Development-Token-Optimization-Guide.md](guides/Agentic-Development-Token-Optimization-Guide.md)** — Dual-Budget token strategy and effort routing.
- **[Agentic-Development-Suggestion-Agent-and-Deployment-Guide.md](guides/Agentic-Development-Suggestion-Agent-and-Deployment-Guide.md)** — First-to-last suggestion & deployment guidance across Solo and Team workflows.
- **[Agentic-Development-Custom-Slash-Command-Universal.md](guides/Agentic-Development-Custom-Slash-Command-Universal.md)** — Operational reference for all 32 `*-ca-agent` commands.
- **[Agentic-Development-Production-Guide-Universal.md](guides/Agentic-Development-Production-Guide-Universal.md)** — Universal ADLC & Hybrid production playbook.
- **Domain Reference Guides:** [Custom-Slash-Command-RMS.md](guides/Agentic-Development-Custom-Slash-Command-RMS.md) · [Custom-Slash-Command-SMS.md](guides/Agentic-Development-Custom-Slash-Command-SMS.md) · [Production-Guide-SMS.md](guides/Agentic-Development-Production-Guide-SMS.md)
