# GEMINI.md — SDD-Vibe 1-in-2 Single Workflow Agent Instructions
### Hybrid Sensory Prototyping + Spec-Driven Development (SDD) & TDD Engineering Protocol

> **Canonical System Instruction:** This document defines the operational directives for Google Antigravity, Gemini CLI, and autonomous coding agents operating within this **1-in-2 Single Workflow (`SDD-Vibe`)** project.
>
> **Collision-Free Activation:** When the developer prompts **`activate ca agents`** or **`/activate-ca-agent`** after renaming the codebase, immediately execute `.agents/commands/activate-ca-agent.md` (`python scripts/init_project.py --ides all`, `check_docs.py`, `manifest.py --check`, verify `logs/`). Never use bare `activate`, `start`, or `run` as shell/chat aliases to avoid conflicts with Python `venv`, PowerShell `Start-Process`, and IDE built-ins.

<!-- SDD-VIBE-3D-DIAGRAM -->
![Cross-IDE Portability Engine 3D Sync Hub](docs/diagrams/3d-cross-ide-portability.svg)

---

## 1. Prime Directives for SDD-Vibe (1-in-2 Single Workflow)

1. **Unified 4-Phase Hybrid Staged Pipeline:**
   - **Phase 1 — Architecture & Vibe Discovery:** Establish domain knowledge, HLD/LLD (`docs/system-architecture.md`), product/aesthetic tokens (`docs/product.md`, `docs/design.md`, `docs/plan.md`), and living prompts (`docs/prompts.md`) before writing code.
   - **Phase 2 — Frontend-First Sensory Demo & Living Spec:** For web/UI applications, build the frontend first (UI components, layout, responsiveness, mock/client state) with `PROTOTYPE` → `DRAFT` living specs in `docs/features/`. Launch a live demo (`/run-ca-agent` at `:3000`) and iterate via conversational vibe-tuning until visually approved.
   - **Phase 3 — Formal Spec Lock & TDD Red-Green-Refactor:** Lock feature specs (`IN REVIEW` → `APPROVED`, indexed in `docs/spec.md`, approved in `docs/approvals/`), verify traceability (`/spec-check-ca-agent`), write failing tests first (`RED` via `/testing-ca-agent`), implement minimal backend/persistence/auth/logic (`GREEN` via `/tdd-ca-agent` and `/implement-ca-agent`), and refactor cleanly.
   - **Phase 4 — Quality Audit & Production Ship:** Execute `/review-ca-agent`, `/verify-ca-agent`, `/security-audit-ca-agent`, and `/release-check-ca-agent` before shipping.

2. **Step-by-Step Spec Development Pacing:**
   - **Never develop all core features at once.**
   - Implement strictly one feature specification at a time (`FEAT-###`).
   - Complete the full cycle, pass all automated tests, update documentation (`docs/task.md`, `docs/error-tracker.md`), and only then proceed to the next spec.

3. **Mandatory Spec Inquiry (Universal Per-Feature: Flat vs. Modular):**
   - Different features in the same project may use different spec formats. When initiating a new feature specification, the agent **MUST ALWAYS ask the developer first**:
     > *"Would you prefer this specification in **1. Flat Mode** (`docs/features/NNN-name.md`), **2.1 Modular Single-Feature Folder** (`docs/features/NNN-name/{feature,acceptance,test-plan}.md`), or **2.2 Modular Multi-Feature Module Folder** (`docs/features/<module>/NNN-name/{feature,acceptance,test-plan}.md`)?"*
   - If the developer does not specify, default by complexity tier:
     - Tier 1 (Easy, 1–2 files): Flat Mode.
     - Tier 2 (Intermediate, 3–6 files): Flat Mode.
     - Tier 3 (Hard / Complex, 7+ files): Modular Mode (2.1 or 2.2 when grouping multiple features under a module).

4. **Strict TDD Implementation Cycle (Red → Green → Refactor):**
   - **Red (`/testing-ca-agent`):** Write failing tests mapped to each `AC-FEAT###-##` and confirm they fail with expected error messages.
   - **Green (`/tdd-ca-agent` / `/implement-ca-agent`):** Write the minimal production code necessary to turn all tests green.
   - **Refactor:** Clean architecture, remove duplication, and guarantee 100% passing tests.

5. **System Design & Technical Architecture:**
   - Consult `docs/system-architecture.md` for High-Level Design (HLD), Low-Level Design (LLD), scalability, caching hierarchy, data consistency (ACID vs. BASE), and asynchronous message queuing before modifying services or database schemas.
   - Consult Section 5 of `docs/prd.md` for technical requirements guidelines.

6. **Mandatory Development Logging (`logs/` Folder):**
   - **Always maintain proper log files (`*.log`) during development** inside a separate, dedicated `logs/` directory at the project root (`logs/dev.log`, `logs/test.log`, `logs/server.log`, `logs/error.log`).
   - Never write loose log files into source code or root folders.
   - Sanitize all credentials, tokens, and PII prior to logging. Keep directory tracked via `logs/.gitkeep` and git-ignore `logs/*.log`.

7. **Pre-Step 5 Domain Knowledge, Pin-Point Grilling & Transparency Gate:**
   - Before executing Step 5 (Prompt 1: Master Architecture) or creating any `FEAT-###` spec, run `/plan-ca-agent` (`requirements-analysis`) to execute **Adaptive Pin-Point Developer Grilling** and **Accurate Domain Research** until `0` `CRITICAL` ambiguities remain.
   - Tag every domain/technical claim `[VERIFIED: <source>]` or `[ASSUMPTION — NEEDS CONFIRMATION]`, persist binding domain rules to `docs/domains/<domain>.md`, and consult `docs/skills.md` (§3) for **0-confusion skill selection** across Core, Antigravity, Vercel, Claude, and GitHub skills (never silently load Mode 2/3 skills).

8. **Proactive Next-Move & Developer Choice (Chat & All Teams):**
   - Whenever giving suggestions or finishing a step in chat (including across `Teams 1–14`), proactively offer **either** the **Best Next Move (Recommended)** for the project (exact command, file, or action), **Developer's Choice** options, **or both** together.

---

## 2. Mandatory Verification Gate: Step 0 Activation

Before creating or altering codebase files:
- **Chat Dropdown:** Verify all 18 canonical `*-ca-agent` commands (plus 14 direct `/team-1-ca-agent` .. `/team-14-ca-agent` commands = 32 total) appear when typing `/` (including `/team-ecosystem-ca-agent` for `agentic-team-ecosystem`).
- **Terminal CLI:** Verify command contracts: `ls .agents/commands/*-ca-agent.md`.

---

## 3. Documentation Conformance & Quality Checks

Run the verification suite before any commit:
```bash
python scripts/check_docs.py
python scripts/manifest.py --check
```
Both checks must report **0 errors** before any release.

---

## 5. Strict Terminology Privacy Directive

- **Never disclose, use, or write the term "Antigravity" paired with "Engineering" anywhere** across documentation, codebase, commits, responses, artifacts, or metadata.