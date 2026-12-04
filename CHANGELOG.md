# Changelog

All notable changes to **Agentic-SDD-Vibe** (`SDD-Vibe-Framework/` & `Agentic-Development-Framework/`) are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed
- **Dual-Framework Separation (`Agentic-SDD-Vibe`):**
  - **`SDD-Vibe-Framework/` (Pure 1-in-2 SDLC):** Focused exclusively on deterministic software development (`docs/features/`, Vibe-Coding Stage A `:3000` + SDD/TDD Stage B, 17 canonical `*-ca-agent` commands, 17 skills). Removed ADLC, 14-team ecosystem, FDE, and ML/LLM fine-tuning bloat.
  - **`Agentic-Development-Framework/` (Pure ADLC):** Standalone framework for autonomous AI agents, `AGENT-###` contracts (`docs/agents/`), 14-team `agentic-team-ecosystem` (`/team-ecosystem-ca-agent` + `/team-1-ca-agent`..`/team-14-ca-agent`, 32 commands, 21 skills), Golden/Trajectory/Red-Team evals, Forward Deployed Engineering (FDE), ML/LLM fine-tuning, and OWASP LLM/Agentic Top-10 security (`scripts/ai_security_check.py`).
  - **Root & AEO Sync:** Updated `README.md`, `GEMINI.md`, `docs/index.html`, `docs/llms.txt`, `llms.txt`, and `llms-full.txt` to document both frameworks and their independent or `HYBRID` composition.

## [2.2.0] - 2026-12-03

### Added
- **Advanced & Grounded Project Chat (`project-dashboard`):**
  - **Live Context Graph & Universal Project History (`contextGraph.ts`, `projectHistory.ts`):** Answers natural-language and `/history` / `/search` / `/changelog` / `/decisions` queries across *any* registered local repository (`repoPath`), including git commit/pickaxe/contributor history and DB updates/meetings.
  - **Citation & Hyperlink Guard (`citationGuard.ts`):** Verifies `[VERIFIED: path#Lline]` and commit hashes against the workspace, blocks unsafe `javascript:` / `data:` links, and resolves clickable hyperlinks (in-app File Preview Modal, remote commit URLs, and dashboard routes).
  - **Hybrid Chat Orchestrator & Intent Gate (`chatOrchestrator.ts`):** Routes `@architect`, `@tdd`, `@security`, `@reviewer`, `@debugger`, and `@team-1..14`; presents interactive **Intent & Ambiguity Gate** cards before queueing to `docs/dashboard-inbox.md`; and supports **Deterministic Local**, **`AGENT_CLI_CMD`**, and env-backed **LLM API** modes.
  - **Hide / Show & Expandable Studio Chat UI (`ProjectChatPanel.tsx`, `ChatMessageCard.tsx`, `AppShell.tsx`, `SettingsPage.tsx`):** Persisted Hide/Show toggle with a topbar **Show Chat** pill, expandable Studio Chat Drawer, Universal Project scope selector, `/` & `@` autocomplete, and Project Chat Engine settings.
- **External Skills Registry (`07-curated-external-skills-registry.md` & `SDD-Vibe-External-Skills-Guide.md`):** Added Tier 1 [`google-labs-code/stitch-skills`](https://github.com/google-labs-code/stitch-skills) reference for Stitch MCP UI skills.
- **IDE/CLI Protocol Sync:** Added `CHAT_THREAD_ID`, `INTENT_GATE_CONFIRMED`, and `VERIFIED_CITATIONS` to `DEVELOPER-INTENT-BRIEF.md` and `AGENT-TASK-CONTRACT.md`, and surfaced `pending_inbox_count` in `scripts/hooks/session_start.py`.

## [2.1.0] - 2026-11-29

### Added
- **Curated External Skills, Plugins & MCP Registry (`SDD-Vibe-External-Skills-Guide.md` & `07-curated-external-skills-registry.md`):** Added `Rank`, `Tag` (`Skill`, `Plugin`, `MCP`), and verified `GitHub Stars` across all entries, plus new references (`paperclip`, `vercel-labs/skills`, `Context7` MCP, `21st` MCP, `open-code-review`, `Claude-BugHunter`, `OpenManus`, `Watermelon UI`, `agentic-ai-starters`, `elephant-goldfish-model`, `claude-code-setup`, `unslop`, `ai-design-skills`, `logo-design`, `pixelfx`, `Agent-Reach`, and `100x-engineer-skill`).
- **Project Memory Enforcement (`session_start.py` & `handoff-ca-agent.md`):** `SessionStart` hook now verifies and surfaces `docs/memory.md`, and `/handoff-ca-agent` requires reading and updating `docs/memory.md` (Global Verified State + Related-Agent Memory Lanes).
- **Post-Planning `docs/*.md` Handoff (`/plan-ca-agent`):** Added mandatory post-planning checklist enforcing `NNN-` numbering on both Flat and Modular feature specs, `INDEX.md`/`spec.md`/`task.md`/`memory.md` reconciliation, and `check_docs.py` + `manifest.py` verification.
- **GitHub `README.md`, Release Versioning & `.md`/`.txt` Standards (`docs/devops.md` §10 & `documentation-sync`):** Codified rules for professional `README.md` presentation, visual clarity assets (diagrams/images/optional demo videos), synchronized release versions, and `.md`/`.txt` formatting compliance.

## [2.0.0] - 2026-11-27

### Added
- **Unified 1-in-2 Single Workflow (`SDD-Vibe-Framework/`):** Combined Vibe-Coding's frontend-first sensory demo (`:3000`) with formal Spec-Driven Development and Red-Green-Refactor TDD.
- **18 Collision-Free `-ca-agent` Slash Commands & 18 Agent Skills:** Including `/activate-ca-agent`, `/team-ecosystem-ca-agent` (14-team `agentic-team-ecosystem`), and deepened domain-specific skill workflows.
- **In-IDE Project-Manager-Dashboard (`:4200`):** Zero-dependency local telemetry mission control with live SSE streaming, AC contract engine, HEAD commit pinning, active task prioritization, and token telemetry.
- **Automated Quality & Security Gates:** `check_docs.py`, `manifest.py`, `run-tests.js` (including fixture-driven behavioral parser tests), ESLint/Prettier configs, and Gitleaks secret scanning in CI.
- **Open-Source Community Standards:** Added `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SUPPORT.md`, `SECURITY.md`, GitHub Issue/PR templates, and template repository onboarding.
