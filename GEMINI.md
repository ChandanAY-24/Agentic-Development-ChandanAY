# GEMINI.md — Agentic-SDD-Vibe Master Agent Configuration
### Dual-Framework Governance: `SDD-Vibe-Framework/` (SDLC) & `Agentic-Development-Framework/` (ADLC)

> **Canonical System Instruction:** This document defines the primary behavioral contract for Google Antigravity, Gemini CLI, and autonomous coding agents operating within **`Agentic-SDD-Vibe`**.

<!-- SDD-VIBE-3D-DIAGRAM -->
![Cross-IDE Portability Engine 3D Sync Hub](docs/diagrams/3d-cross-ide-portability.svg)

---

## 1. Dual-Framework Architecture (`Agentic-SDD-Vibe`)

This repository provides two clean, standalone, production-grade engineering frameworks that can be used independently or composed together for `HYBRID` applications:

```text
=============================================================================================
                  AGENTIC-SDD-VIBE DUAL-FRAMEWORK REPOSITORY
---------------------------------------------------------------------------------------------
1. SDD-Vibe-Framework/              Pure 1-in-2 SDLC (Vibe-Coding + SDD + TDD)
   * Pipeline: Phase 1 (Architecture) -> Phase 2 (Frontend Sensory Demo :3000)
               -> Phase 3 (Formal Spec Lock & TDD Red-Green-Refactor) -> Phase 4 (Ship)
   * Specs:    docs/features/ (Flat, Modular 2.1 Single-Feature, Modular 2.2 Module Folder)
   * Best For: Web apps, SaaS MVPs, APIs, databases, auth, deterministic software

2. Agentic-Development-Framework/   Pure ADLC (Multi-Agent, 14-Team Ecosystem, Evals, FDE)
   * Pipeline: Phase 1 (Autonomy & Budgets) -> Phase 2 (Trajectory Sandbox)
               -> Phase 3 (AGENT-### Lock + Golden/Trajectory/Red-Team Evals) -> Phase 4 (AgentOps)
   * Specs:    docs/agents/ (Flat & Modular AGENT-### contracts + EVAL-AGENT###-##)
   * Best For: AI agents, RAG, MCP tool loops, LLM fine-tuning, ML/CV, FDE engagements
=============================================================================================
```

When an agent session begins, defer to the canonical framework instructions:
- Deterministic SDLC projects: `SDD-Vibe-Framework/GEMINI.md` and `SDD-Vibe-Framework/AGENTS.md`
- Agentic / ADLC / 14-Team projects: `Agentic-Development-Framework/GEMINI.md` and `Agentic-Development-Framework/AGENTS.md`

---

## 2. Core Operational Directives for Gemini Agents

### Directive 1: Never Code Speculatively
- **Do not start coding immediately.**
- Always execute the 5-step cyclic loop:
  1. **Reading Prompt:** Ingest requirements, scope, and constraints.
  2. **Analysis Prompt & Plan:** Deconstruct architectural impact, dependencies, and risk.
  3. **Check/Recheck `docs/` and `playbooks/`:** Review system architecture and rules.
  4. **Review `*.md` Guidelines:** Identify documents requiring project-specific updates.
  5. **Overwrite Full Guidelines:** Update living documentation before writing implementation code.
  6. **Spec-by-Spec Pacing:** Develop strictly one specification at a time.

### Directive 2: Mandatory Step 0 Slash Command Activation
Before creating any application code or directories:
- **Chat Dropdown:** Verify that all 18 canonical `*-ca-agent` custom slash commands (plus 14 direct `/team-1-ca-agent` .. `/team-14-ca-agent` commands = 32 total) appear in the autocomplete palette when typing `/` (including `/team-ecosystem-ca-agent` as the first-choice orchestrator for `agentic-team-ecosystem`).
- **Terminal CLI:** Verify command contracts exist via `ls SDD-Vibe-Framework/.agents/commands/*-ca-agent.md` (or `ls .agents/commands/*-ca-agent.md` inside an instantiated project).

### Directive 3: Canonical Agent Authority
- `.agents/` is the sole cross-IDE source of truth for custom slash commands and skills.
- IDEs dynamically configure their own settings during deployment.
- External skills are **developer choice**: installed on-demand from GitHub, never forced or hardcoded.

### Directive 4: Single Canonical License
- The master license is `LICENSE.md` in the repository root (MIT License).

### Directive 5: Strict Terminology Privacy
- **Never disclose, use, or write the term "Antigravity" paired with "Engineering" anywhere** across documentation, codebase, commits, responses, artifacts, or metadata.

### Directive 6: Mandatory Development Logging (`logs/` Folder)
- **Always maintain proper log (`*.log`) files during development** inside a separate, dedicated `logs/` folder at the project root (`logs/dev.log`, `logs/test.log`, `logs/server.log`, `logs/error.log`).
- Never dump unorganized log files or test outputs in the root directory or source folders.
- Ensure all sensitive credentials, API keys, and personal data (PII) are strictly sanitized/redacted prior to writing to `logs/*.log`.
- Keep the `logs/` directory tracked in git via `logs/.gitkeep` while ignoring individual `logs/*.log` files in `.gitignore`.

### Directive 7: Pre-Prompting Domain Knowledge & System Design Synthesis (Before Step 5 / First Prompting)
- **Before executing Step 5 (First Prompting in SDD-TDD)** or the initial planning prompt in Vibe-Coding, ensure deep domain knowledge (industry vocabulary, business rules, regulatory standards) and comprehensive system design (HLD/LLD, data flow, entity relationships) are established.
- **AI Agent Consultation Protocol:** If domain knowledge or system design blueprints are not available manually, the developer **MUST ask the AI agent** to explain and formulate the overall system design, component boundaries, and domain taxonomy during the pre-planning phase.
- **First Prompt Integration:** The synthesized domain knowledge and system design must be explicitly integrated into Prompt 1 so the agent models architecture before any code or specifications are scaffolded.

### Directive 8: Staged Web App Development (Frontend-First Verification & Progressive Hardening)
- **For website and web application development, do NOT try to build all features at once.**
- Development must strictly proceed through progressive stages:
  1. **Stage A — Frontend-First Development & Sensory/Interactive Demo:** Develop the frontend first (UI components, styling, responsive layouts, mock/client-side state, and interactive controls). Run a live demo (`/run-ca-agent`) and ensure design, layout, functionalities, and features are completely verified and approved on screen.
  2. **Stage B — Backend Integration & Persistence:** Only after the frontend demo run is verified and working properly, implement backend API endpoints, persistent database models, migrations, and transactional business logic.
  3. **Stage C — Authentication, Security & Permissions:** Implement authentication guards, RBAC/ABAC authorization, Row-Level Security (RLS), input validation, and CSRF/rate-limiting protections.
  4. **Stage D — Testing, Production Readiness & Maintenance:** Execute full automated test suites (unit, integration, contract, E2E), performance optimization, CI/CD verification gates, error tracking, and maintenance runbooks.

### Directive 9: Proactive Next-Move & Developer Choice (Chat & All Teams)
- Whenever giving suggestions or finishing a step in chat (including across `Teams 1–14`), proactively offer **either** the **Best Next Move (Recommended)** for the project (exact command, file, or action), **Developer's Choice** options, **or both** together so the developer can accept the optimal next step or choose their own path.

---

## 3. The 18 Canonical Collision-Free Slash Commands (+ 14 Team Commands)

All custom slash commands carry the `-ca-agent` namespace to guarantee zero collisions with IDE-reserved tokens:

| Slash Command | File Location | Operational Scope |
|---|---|---|
| `/activate-ca-agent` | `.agents/commands/activate-ca-agent.md` | Activates and syncs all 32 `*-ca-agent` slash commands (18 canonical + 14 team), skills, and hooks for the current IDE. |
| `/plan-ca-agent` | `.agents/commands/plan-ca-agent.md` | Pre-development research, architecture proposal, and plan artifact generation in read-only mode. |
| `/run-ca-agent` | `.agents/commands/run-ca-agent.md` | Documented local startup and runtime verification; reports observed URLs. |
| `/tdd-ca-agent` | `.agents/commands/tdd-ca-agent.md` | Red-Green-Refactor test-driven implementation cycle; requires approved spec version and failing tests. |
| `/testing-ca-agent` | `.agents/commands/testing-ca-agent.md` | Targeted test suite execution and failure reporting without altering application code. |
| `/implement-ca-agent` | `.agents/commands/implement-ca-agent.md` | Scope-restricted feature implementation adhering strictly to approved specifications. |
| `/review-ca-agent` | `.agents/commands/review-ca-agent.md` | Pre-commit diff, lint, and security review to prevent unauthorized changes and secret leaks. |
| `/verify-ca-agent` | `.agents/commands/verify-ca-agent.md` | Objective quality gate verification against specifications and acceptance criteria. |
| `/spec-check-ca-agent` | `.agents/commands/spec-check-ca-agent.md` | Feature spec traceability and criteria check across `docs/features/` (Flat or Modular). |
| `/task-ca-agent` | `.agents/commands/task-ca-agent.md` | Atomic task execution and contract enforcement for isolated units of work. |
| `/security-audit-ca-agent` | `.agents/commands/security-audit-ca-agent.md` | SAST, secret leak, and dependency audit across the repository. |
| `/release-check-ca-agent` | `.agents/commands/release-check-ca-agent.md` | Final production gate and evidence-based ship/no-ship decision. |
| `/change-request-ca-agent` | `.agents/commands/change-request-ca-agent.md` | Formal change impact assessment and spec revision before modifying approved code. |
| `/handoff-ca-agent` | `.agents/commands/handoff-ca-agent.md` | Verifiable engineering handoff report generation for team transfers. |
| `/dashboard-ca-agent` | `.agents/commands/dashboard-ca-agent.md` | Launches and verifies the live In-IDE Project-Manager-Dashboard (`:4200` / `:3000` + `:4000`). |
| `/errorlogs-ca-agent` | `.agents/commands/errorlogs-ca-agent.md` | Structured runtime error and diagnostic log analysis. |
| `/gitlogs-ca-agent` | `.agents/commands/gitlogs-ca-agent.md` | Commit history and git traceability validation against authorized task IDs. |
| `/team-ecosystem-ca-agent` | `.agents/commands/team-ecosystem-ca-agent.md` | Orchestrates the optional 14-team `agentic-team-ecosystem` skill step by step across SaaS, E-commerce, Brand, Software, App, ML/DL/DS, CV, and OS builds. |
