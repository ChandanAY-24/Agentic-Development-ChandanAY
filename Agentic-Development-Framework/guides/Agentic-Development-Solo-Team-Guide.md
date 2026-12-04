# Agentic-Development Solo & Team Developer Guide
### One Unified Architecture, One Single Connection Point (`APPROVED FEAT-###` → `TASK-###`), Zero-Conflict Scaling

<!-- SDD-VIBE-3D-DIAGRAM -->
![14-Team Agentic Ecosystem 3D Topology](../docs/diagrams/3d-agentic-ecosystem.svg)

<div align="center">

[![Workflow](https://img.shields.io/badge/Workflow-Solo_%E2%86%94_Team_Unified-blue?style=for-the-badge)](.)
[![Seam](https://img.shields.io/badge/Single_Seam-FEAT--%23%23%23_%E2%86%92_TASK--%23%23%23-indigo?style=for-the-badge)](../docs/task.md)
[![Ecosystem](https://img.shields.io/badge/14--Team_Ecosystem-Conflict--Free-teal?style=for-the-badge)](Agentic-Development-Team-Based-Guide.md)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](../../LICENSE.md)

**Engineering Lead:** Chandan Adhikary · **Standard:** Agentic-Development 2.1.0 Universal

</div>

---

## 1. The Core Concept: One Single Connection Point

You do **not** need one framework for a **Solo Developer** and a different framework for a **Team of Developers** (or for the **14-Team `agentic-team-ecosystem`**).

In **Agentic-Development**, both **Solo Developer Development** and **Team Developer Development** share the exact same upstream discovery/UI prototype (Stage A) and the exact same downstream quality/security/release gates (Stage B). They connect at **one single architectural seam**:

> **The `APPROVED` Feature Contract (`FEAT-###` + `APR-###` in `docs/spec.md`) → Scoped `TASK-###` Execution Board (`docs/task.md`)**

At this single seam, every `TASK-###` carries `Mode` (`solo` or `team`), `Owner`, `Branch`, `Depends on`, and `Allowed files`. Switching between Solo and Team happens at any `TASK-###` boundary—with **zero refactoring** of specs, architecture, or tests.

```mermaid
%%{init: {'flowchart': {'curve': 'basis', 'padding': 16, 'nodeSpacing': 26, 'rankSpacing': 42}}}%%
flowchart TB
    classDef shared fill:#0f172a,stroke:#38bdf8,stroke-width:1.5px,color:#f8fafc;
    classDef seam fill:#451a03,stroke:#fbbf24,stroke-width:2px,color:#fffbeb;
    classDef solo fill:#2e1065,stroke:#c084fc,stroke-width:1.5px,color:#faf5ff;
    classDef team fill:#064e3b,stroke:#34d399,stroke-width:1.5px,color:#ecfdf5;

    StageA["`**Shared Upstream Trunk: Stage A**
    Phase 1: Architecture & Vibe (docs/system-architecture.md, docs/design.md)
    Phase 2: Frontend Sensory Demo (/run-ca-agent at :3000)`"]:::shared

    Seam{{"`**⚡ SINGLE CONNECTION POINT (The Seam)**
    APPROVED FEAT-### (docs/spec.md + APR-###)
    -> Scoped TASK-### (docs/task.md)
    Mode | Owner | Branch | Depends on | Allowed files`"}}:::seam

    Solo["`**👤 Solo Developer Track (Mode: solo)**
    • Sequential TASK-### (1 FEAT-### at a time)
    • Main Agent + Global Verified State (docs/memory.md)
    • Optional JIT /team-ecosystem-ca-agent boosts`"]:::solo

    Team["`**👥 Team Developer Track (Mode: team)**
    • Parallel READY TASK-### on feat/FEAT-###-TASK-###-* branches
    • Disjoint Allowed files + serialized Depends on
    • 14-Team Ecosystem + Team 1 Kanban + Scoped Memory Lanes`"]:::team

    Gate["`**🚀 Shared Downstream Convergence: Stage B**
    /review-ca-agent -> /verify-ca-agent -> /security-audit-ca-agent -> /release-check-ca-agent`"]:::shared

    StageA --> Seam
    Seam -->|"Mode: solo"| Solo
    Seam -->|"Mode: team"| Team
    Solo <-->|"/handoff-ca-agent (docs/handoff.md)"| Team
    Solo --> Gate
    Team --> Gate
```

---

## 2. Solo Developer Workflow (`Mode: solo`)

Ideal for an individual founder, indie builder, or single maintainer working with an AI coding agent:

1. **Stage A (Discovery & Sensory Demo):** Run `/plan-ca-agent` (Domain + HLD/LLD + `docs/design.md`), build the UI shell in `PROTOTYPE`/`DRAFT`, and verify at `:3000` via `/run-ca-agent`.
2. **Cross the Seam (`Mode: solo`):** Lock `FEAT-###` (`IN REVIEW` → `APPROVED` in `docs/spec.md` + `docs/approvals/APR-###.md`). Create sequential `TASK-###` items in `docs/task.md` (`Mode: solo`, `Owner: Solo Dev / Main Agent`).
3. **Sequential Execution:** Work strictly **one `FEAT-###` / `TASK-###` at a time**:
   - `/spec-check-ca-agent` → `/testing-ca-agent` (`RED`) → `/tdd-ca-agent` / `/implement-ca-agent` (`GREEN/REFACTOR`)
   - Keep `Global Verified State` updated in `docs/memory.md`.
   - Optionally invoke `/team-ecosystem-ca-agent` JIT when you need specialized help (e.g., Team 6 security audit or Team 13 SEO/GEO).
4. **Stage B Convergence:** Run `/review-ca-agent` → `/verify-ca-agent` → `/security-audit-ca-agent` → `/release-check-ca-agent`.

---

## 3. Team Developer Workflow (`Mode: team`) — Same GitHub Repo Playbook

When **multiple human developers** (and/or the **14-Team `agentic-team-ecosystem`**) work on the **same GitHub repository**, the `APPROVED FEAT-###` → `TASK-###` seam prevents collisions by enforcing **branch isolation, disjoint file ownership, serialized shared dependencies, and lane-scoped memory**.

### 3.1 GitHub Branch, Worktree & PR Topology

- **Protected `main` Branch:** Direct pushes to `main` are blocked. Every change enters via Pull Request with required CI checks (`python scripts/check_docs.py`, `python scripts/manifest.py --check`, test suite, lint, secret scan).
- **1 `TASK-###` = 1 Branch = 1 PR:** Every developer claims a `READY` task in `docs/task.md` and creates a branch named:
  ```text
  feat/FEAT-###-TASK-###-short-slug
  ```
- **Parallel Local Isolation (`git worktree`):** When one developer or agent orchestrator runs multiple tasks/reviews locally, use `git worktree` per branch so build caches, `logs/`, and uncommitted edits never collide.
- **Small, Reviewable PRs:** Keep each `TASK-###` small enough for one focused PR (`docs/task.md` Section 7).

### 3.2 Disjoint `Allowed files` & Serialized Shared Resources

Before two developers work in parallel on the same `FEAT-###` or across different features:

1. **Disjoint `Allowed files`:** Every parallel `READY` `TASK-###` MUST declare non-overlapping `Allowed files` globs:
   - *Developer A (Backend / Team 4 API):* `src/api/auth/**`, `tests/api/auth/**`
   - *Developer B (Frontend / Team 3 & 4 UI):* `src/ui/auth/**`, `tests/ui/auth/**`
   - *Developer C (ML/CV/Worker / Team 4):* `src/workers/scoring/**`, `tests/workers/scoring/**`
2. **Serialized Shared Files (`Depends on: TASK-###`):** Files that naturally cause merge conflicts—database schema migrations (`docs/database.md`, `migrations/`), root dependency manifests (`package.json`, `requirements.txt`), and shared layout shells—MUST be assigned to a single prerequisite `TASK-###` and marked `Depends on: TASK-###` for downstream tasks.
3. **Immutable `APPROVED` Specs:** `docs/spec.md`, `docs/agents/*.md`, and `docs/features/*.md` are **read-only** during implementation. If a contract needs to change, a developer opens a dedicated `/change-request-ca-agent` PR (`CR-###`) and gets approval **before** parallel code tasks resume.

### 3.3 How Team Developers Connect With Each Other (4-Channel Sync Loop)

Developers and their AI agents stay synchronized without constant meetings or context guesswork through four canonical channels:

| Sync Channel | Source of Truth | How Developers Connect |
| :--- | :--- | :--- |
| **1. Contract Sync** | `docs/spec.md`, `docs/agents/NNN-*.md`, `docs/apis.md` | Agent, Frontend, Backend, QA, and Security all build and eval/test against the exact same `APPROVED` `AGENT-###` / `FEAT-###` version and `EVAL-*` / `AC-*` IDs. |
| **2. Task & Kanban Sync** | `docs/task.md` + `Team 1` Kanban / GSheet CSV | Every `TASK-###` shows `Mode: team`, `Owner`, `Branch`, `Depends on`, and `Status` (`BACKLOG` → `READY` → `IN_PROGRESS` → `REVIEW` → `DONE`) so nobody claims duplicate work. |
| **3. Memory & Handoff Sync** | `docs/memory.md` (Scoped Lanes) + `/handoff-ca-agent` (`docs/handoff.md`) | Each developer's AI agent writes a compact **Memory Delta** (`source:` + `DD-MM-YYYY`) only to its **Related-Agent Memory Lane** (Architecture, UI/UX, Implementation/TDD, Security/QA, Ops). Passing work to another dev/QA/Ops triggers `/handoff-ca-agent`. |
| **4. PR & Quality Gate Sync** | `/review-ca-agent`, `/verify-ca-agent`, `/security-audit-ca-agent`, CI | PR templates link `FEAT-###`, `TASK-###`, `AC-*` → `TEST-*` evidence, and reviewer sign-off before merging to `main`. |

### 3.4 Team Challenges & Risk Prevention Matrix

| Challenge / Risk in Same GitHub Repo | Agentic-Development Prevention Control | Enforced By |
| :--- | :--- | :--- |
| **Code merge conflicts** | Disjoint `Allowed files` per `TASK-###` + `1 TASK = 1 branch = 1 PR` + daily rebase on `main` | `docs/task.md`, `/task-ca-agent`, `/review-ca-agent` |
| **`docs/` & `spec.md` merge conflicts** | `APPROVED` specs are read-only (CR-only edits); `docs/memory.md` is partitioned into 5 scoped lanes; `docs/task.md` updates are scoped per PR | `docs/change-control.md`, `docs/memory.md` |
| **Conflicting DB migrations / `package.json`** | Shared files serialized via `Depends on: TASK-###` before parallel feature tasks unlock (`READY`) | `docs/task.md` Section 8–9 |
| **Broken `main` / integration drift** | Mandatory `RED → GREEN` TDD locally + full CI suite (`run-tests.js`, lint, `check_docs.py`, `manifest.py --check`) on every PR | `docs/devops.md`, CI workflow |
| **Duplicate / overlapping work** | Single `Owner` + `Branch` lock on `IN_PROGRESS` `TASK-###` + `Team 1` Kanban sync | `docs/task.md`, `Team 1` |
| **Context loss between developers or AI sessions** | `/handoff-ca-agent` updates `docs/handoff.md` + `docs/memory.md` Memory Delta with verified `source:` links and commit SHAs | `/handoff-ca-agent`, `docs/memory.md` |
| **Cross-IDE drift (Cursor vs. Antigravity vs. Claude Code)** | Canonical `.agents/` synced to all IDEs via `python scripts/sync_ide_adapters.py --ides all` | `AGENTS.md`, `sync_ide_adapters.py` |
| **Secret leaks & out-of-scope AI edits** | Pre-commit secret checks, `logs/*.log` gitignored, `/security-audit-ca-agent`, and `/review-ca-agent` diff check against `Allowed files` | `docs/security.md`, `/review-ca-agent` |

---

## 4. How the 14-Team `agentic-team-ecosystem` + Agentic-Development Work Together

**`agentic-team-ecosystem` and Agentic-Development are one unified system**—whether you are a Solo developer invoking virtual teams JIT or a Multi-Developer team assigning human + agent owners:

1. **Steps 0–3 (Shared Stage A):** **Team 14** (Manual Workflow Guider) + **Team 2** (Arch) + **Team 12** (ROI) + **Team 3** (UI/UX) + **Team 4 [UI only]** establish one shared architecture and `:3000` sensory demo.
2. **Step 4 (The Single Connection Point):** **Team 1** (PM / Kanban) decomposes `APPROVED` `FEAT-###` specs into `TASK-###` items in `docs/task.md` with `Mode: team`, `Owner`, `Branch`, `Depends on`, and disjoint `Allowed files`.
3. **Step 5 (Conflict-Free Parallel Build):** Multiple developers + **Team 4** specialists (Backend, Frontend, DB, AI/ML/CV/OS) execute independent `TASK-###` branches in parallel and log deltas to their scoped `docs/memory.md` lanes.
4. **Steps 6–9 (Unified Quality & Ops Gates):** Every PR passes **Team 5** (Testing) → **Team 6** (Security) → **Team 7** (Review) → **Team 8** (QA). **Team 11** + `/handoff-ca-agent` packages `docs/handoff.md` for **Team 9** (Deploy Ops) and **Team 10** (24×7 Maintenance).

---

## 5. Seamless Mode Switching (Solo ↔ Team)

### Scaling Up: Solo → Team (At Any `TASK-###` Boundary)
1. Finish or cleanly pause the active `TASK-###` so `main` is green (`python scripts/check_docs.py`, `python scripts/manifest.py --check`, tests pass).
2. Run `/handoff-ca-agent` to record verified state, open ACs, and environment setup in `docs/handoff.md` and `docs/memory.md`.
3. Decompose upcoming `APPROVED` `FEAT-###` work in `docs/task.md` into `Mode: team` `TASK-###` items with `Owner`, `Branch`, `Depends on`, and disjoint `Allowed files`.
4. New team members run `python scripts/init_project.py --ides all` and claim `READY` tasks on `feat/FEAT-###-TASK-###-*` branches.

### Scaling Down: Team → Solo Maintainer
1. Merge or close active `feat/FEAT-###-TASK-###-*` PRs.
2. Run `/handoff-ca-agent` (`Team → Solo Maintainer`) to consolidate `docs/handoff.md` and `docs/memory.md` (`Global Verified State`).
3. Switch subsequent `TASK-###` entries in `docs/task.md` to `Mode: solo` and continue sequentially.

---

## 6. Quick Comparison: Solo vs. Team at the Seam

| Dimension | Solo Developer (`Mode: solo`) | Team Developers (`Mode: team`) |
| :--- | :--- | :--- |
| **Upstream (Stage A)** | Identical (`docs/product.md`, `docs/design.md`, `:3000` demo) | Identical (`docs/product.md`, `docs/design.md`, `:3000` demo) |
| **Connection Seam** | `APPROVED FEAT-###` → `TASK-###` (`docs/task.md`) | `APPROVED FEAT-###` → `TASK-###` (`docs/task.md`) |
| **Execution Cadence** | Sequential (`1 FEAT-###` / `TASK-###` at a time) | Parallel `READY` `TASK-###` with disjoint `Allowed files` |
| **GitHub Branching** | `main` or short feature branch per `FEAT-###` | Protected `main` + `1 TASK-### = 1 branch = 1 PR` |
| **Memory Scope** | `Global Verified State` in `docs/memory.md` | Scoped `Related-Agent Memory Lanes` + `/handoff-ca-agent` |
| **14-Team Ecosystem** | Optional JIT via `/team-ecosystem-ca-agent` | Step 4 (`Team 1`) → Step 5 (`Team 4`) → Step 6 (`Teams 5–8`) |
| **Downstream (Stage B)** | Identical (`/review`, `/verify`, `/security-audit`, `/release-check`) | Identical (`/review`, `/verify`, `/security-audit`, `/release-check`) |
