# Changelog

All notable changes to **SDD-Vibe** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
