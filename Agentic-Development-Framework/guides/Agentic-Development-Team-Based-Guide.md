# Agentic-Development Detailed "When & What to Use" Team-Based Guide
### Complete Operational Playbook for the 4-Group / 14-Team `agentic-team-ecosystem`

<!-- SDD-VIBE-3D-DIAGRAM -->
![14-Team Agentic Ecosystem 3D Topology](../docs/diagrams/3d-agentic-ecosystem.svg)

<div align="center">

[![Ecosystem](https://img.shields.io/badge/Ecosystem-4_Groups_•_14_Teams-blue?style=for-the-badge)](.)
[![Activation](https://img.shields.io/badge/Activation-Just--In--Time_(JIT)_Opt--In-indigo?style=for-the-badge)](.)
[![Commands](https://img.shields.io/badge/Trigger-/team--ecosystem--ca--agent-teal?style=for-the-badge)](.)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](../../LICENSE.md)

**Engineering Lead:** Chandan Adhikary · **Release:** Agentic-Development 2.0.0 Universal

</div>

---

## 1. How the 14-Team Ecosystem Works (Zero Token Bloat)

When you activate **`/team-ecosystem-ca-agent`**, **all 14 teams do NOT run at once**.
- At **Step 0**, only the **Main Agent (Orchestrator)** and **Team 14 (Manual Workflow Guider)** wake up.
- **Teams 1–13 stay DORMANT** (using zero context tokens) until either:
  1. You **explicitly ask** for a team (e.g., *"activate Team 6 security audit"*), **OR**
  2. You reach the exact step gate where that team is needed, and you reply **"yes / activate Team N"** to the **Team Activation Notice**.

```mermaid
%%{init: {'flowchart': {'curve': 'basis', 'padding': 16, 'nodeSpacing': 22, 'rankSpacing': 38}}}%%
flowchart TB
    classDef dev fill:#451a03,stroke:#fbbf24,stroke-width:2px,color:#fffbeb;
    classDef orch fill:#2e1065,stroke:#c084fc,stroke-width:1.5px,color:#faf5ff;
    classDef g1 fill:#0f172a,stroke:#38bdf8,stroke-width:1.5px,color:#f8fafc;
    classDef g2 fill:#082f49,stroke:#0284c7,stroke-width:1.5px,color:#f0f9ff;
    classDef g3 fill:#064e3b,stroke:#34d399,stroke-width:1.5px,color:#ecfdf5;
    classDef g4 fill:#1e1b4b,stroke:#818cf8,stroke-width:1.5px,color:#e0e7ff;

    Dev(["`**👤 Developer (Human Authority)**
Invokes /team-ecosystem-ca-agent`"]):::dev --> Orch["`**🤖 Main Agent + Team 14**
Step 0 Intake & Step-by-Step Guider`"]:::orch

    Orch -->|"Step 1-2 & 4"| G1["`**Group 1: Strategy & PM**
Team 1 (Kanban/GSheet) • Team 2 (Research/Arch/REA)`"]:::g1
    Orch -->|"Step 3 & 5"| G2["`**Group 2: Design & Build**
Team 3 (UI/UX/Brand) • Team 4 (Dev/DB/AI/CV/OS)`"]:::g2
    Orch -->|"Step 6, 8 & 9"| G3["`**Group 3: Verify & Ops**
Teams 5-8 (Test/Sec/Rev/QA) • Team 9 (Deploy) • Team 10 (24/7)`"]:::g3
    Orch -->|"Step 1, 7 & 9"| G4["`**Group 4: Docs, BI & Growth**
Team 11 (Docs/PPT) • Team 12 (ROI/Finance) • Team 13 (Marketing/GEO)`"]:::g4
```

### How All 14 Teams Inter-Relate (Handoffs & Feedback Loops)

```mermaid
%%{init: {'flowchart': {'curve': 'basis', 'padding': 16, 'nodeSpacing': 24, 'rankSpacing': 42}}}%%
flowchart TB
    classDef dev fill:#451a03,stroke:#fbbf24,stroke-width:2px,color:#fffbeb;
    classDef guide fill:#2e1065,stroke:#c084fc,stroke-width:1.5px,color:#faf5ff;
    classDef g1 fill:#0f172a,stroke:#38bdf8,stroke-width:1.5px,color:#f8fafc;
    classDef g2 fill:#082f49,stroke:#0284c7,stroke-width:1.5px,color:#f0f9ff;
    classDef g3 fill:#064e3b,stroke:#34d399,stroke-width:1.5px,color:#ecfdf5;
    classDef g4 fill:#1e1b4b,stroke:#818cf8,stroke-width:1.5px,color:#e0e7ff;
    classDef loop fill:#4c0519,stroke:#fb7185,stroke-width:1.5px,color:#fff1f2;

    Dev(["👤 Developer Sign-Off Gates"]):::dev
    T14["🧭 Team 14: Manual Workflow Guider\n(Guides Every Step 0-9)"]:::guide

    subgraph Group1 ["Group 1: Strategy & PM"]
        T2["🔎 Team 2: Research, Arch & REA\n(Steps 1-2: HLD/LLD/DB)"]:::g1
        T1["📋 Team 1: PM / Kanban / GSheet\n(Step 4: Task Sync & CSV)"]:::g1
    end

    subgraph Group2 ["Group 2: Design & Core Build"]
        T3["🎨 Team 3: UI/UX & Brand Design\n(Step 3: Tokens & :3000 Demo)"]:::g2
        T4["⚙️ Team 4: Core Dev / DB / AI / CV / OS\n(Step 3 UI & Step 5 TDD)"]:::g2
    end

    subgraph Group3 ["Group 3: Verify, Security & Ops"]
        direction LR
        T5["🧪 Team 5: Testing"]:::g3
        T6["🛡️ Team 6: Security"]:::g3
        T7["🔍 Team 7: Review"]:::g3
        T8["✅ Team 8: QA"]:::g3
        T9["🚀 Team 9: Deploy Ops\n(Step 8)"]:::g3
        T10["📡 Team 10: 24/7 Ops\n(Step 9)"]:::g3
    end

    subgraph Group4 ["Group 4: Docs, Business & Growth"]
        T12["📊 Team 12: BI / ROI / Finance\n(Step 1 & Step 9)"]:::g4
        T11["📑 Team 11: Docs / PRD / PPT\n(Step 7)"]:::g4
        T13["📣 Team 13: Brand / SEO / GEO\n(Steps 1, 7 & 9)"]:::g4
    end

    Dev <-->|"Step Gates"| T14
    T14 -->|"Step 1 Intake"| T2
    T12 -->|"ROI & Risk Input"| T2
    T13 -.->|"Brand Context (Step 1)"| T2

    T2 -->|"Design Tokens & Spec"| T3
    T2 -->|"HLD/LLD & Schema"| T4
    T3 -->|"UI Prototype (:3000)"| T4
    T3 ==>|"UI Approved -> Step 4"| T1
    T1 -->|"TASK-### & Spec Lock"| T4

    T4 -->|"Step 5 Unit Tests Green"| T5
    T5 -->|"Pass"| T6
    T6 -->|"Clean"| T7
    T7 -->|"Approved"| T8

    T6 -.->|"Security Fix Needed"| T4
    T7 -.->|"Review Changes"| T4

    T8 -->|"Step 7 Packaging"| T11
    T8 -->|"Step 7 GTM / GEO"| T13
    T11 -->|"Release Ready -> Step 8"| T9
    T9 -->|"Live in Prod -> Step 9"| T10

    T10 -.->|"CVE / Bug Escalation"| T4
    T10 -->|"Metrics & Feedback"| T12
    T10 -->|"Growth Signals"| T13
    T12 -.->|"Next Feature ROI"| T2

    style Group1 fill:#0b1120,stroke:#334155,stroke-width:1.5px,color:#e2e8f0
    style Group2 fill:#0b1120,stroke:#334155,stroke-width:1.5px,color:#e2e8f0
    style Group3 fill:#0b1120,stroke:#334155,stroke-width:1.5px,color:#e2e8f0
    style Group4 fill:#0b1120,stroke:#334155,stroke-width:1.5px,color:#e2e8f0
```

---

## 2. Master "When & What to Use" Table (All 14 Teams)

| Team | Group | Exact **WHEN** to Use (Step & Gate) | Exact **WHAT** It Does & Produces | Agentic-Development Command(s) | Model Tier & Key Skills |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Team 1** *(PM / Kanban)* | Group 1 | **Step 4:** Immediately after Step 3 Frontend UI Demo is approved | Initializes Kanban board, updates `docs/task.md`, exports **Google Sheet CSV** (`/api/kanban-export`) | `/task-ca-agent`, `/dashboard-ca-agent` (`#ecosystem`) | **🟢 Lite/Fast** · `task-planner` |
| **Team 2** *(Research / Arch / REA)* | Group 1 | **Steps 1–2:** Discovery, grilling, architecture, or reverse-engineering legacy code | Grills requirements, creates HLD/LLD, DFD/UML, ER diagrams, `docs/plan.md`, `docs/system-architecture.md`, model evals | `/plan-ca-agent` | **🔥 Full-Potential Pro** · `requirements-analysis`, `architecture-review`, `grill-me`, `plannotator`, `diagram-design`, `REA` |
| **Team 3** *(UI / UX / Brand Design)* | Group 2 | **Step 3:** Frontend / Interface Design & Sensory Demo *(skip for headless/OS unless dashboard UI needed)* | Creates visual tokens (`docs/design.md`), responsive UI mockups, copy, & interactive `:3000` UI prototype | `/implement-ca-agent` (UI), `/run-ca-agent` | **⚡ Standard** · `ui-fidelity-review`, `vercel-labs/agent-skills`, `Realtime-color`, `motion-primitives`, `Haikei` |
| **Team 4** *(Core Dev / AI / CV / OS)* | Group 2 | **Step 3 (UI only)** & **Step 5:** After `FEAT-###` is `APPROVED` + `APR-###` locked | Implements backend APIs, DB/RLS, auth, AI/RAG/ML/CV, or OS/HAL code under Red-Green-Refactor TDD + `logs/` | `/spec-check-ca-agent`, `/tdd-ca-agent`, `/implement-ca-agent` | **🔥 Pro (Logic/DB)** / **⚡ Standard** · `tdd-enforcer`, `database-migration-review`, `dify`/`openhands` |
| **Team 5** *(Testing)* | Group 3 | **Step 6 (Gate 1):** After Step 5 unit tests pass | Runs unit, integration, API contract, alpha/beta, white/black/grey-box, & E2E browser suites (`logs/test.log`) | `/testing-ca-agent` | **🟢 Lite/Fast** · `playwright` (`microsoft/playwright`) |
| **Team 6** *(Security Testing)* | Group 3 | **Step 6 (Gate 2):** After Team 5 passes *(mandatory for auth, PII/HIPAA/FERPA, web, OS)* | Runs 27-point security audit, SAST, secret scanning, CVE check, RBAC/2FA/upload checks | `/security-audit-ca-agent` | **🔥 Full-Potential Pro** · `security-auditor`, `gitleaks`, `semgrep`, `trivy`, `trufflehog` |
| **Team 7** *(Code Review)* | Group 3 | **Step 6 (Gate 3):** After Team 6 security scan is clean | Audits `git diff`, scope adherence, code quality, and `AC-*` → `TEST-*` traceability | `/review-ca-agent` | **⚡ Standard / Pro** · `code-reviewer`, `api-contract-review`, `plannotator` |
| **Team 8** *(Quality Assurance)* | Group 3 | **Step 6 (Gate 4):** Final gate before docs/packaging | Produces objective QA scorecard, accessibility (`a11y`) & performance checks, and ship/no-ship readiness | `/verify-ca-agent` | **🔥 Pro / ⚡ Standard** · `accessibility-auditor`, `performance-profiler` |
| **Team 9** *(Deployment Ops)* | Group 3 | **Step 8:** When deploying to staging or production | Configures Docker, Nginx, Redis, AWS/VPS/Vercel/Render, DB sharding, scaling, & rate limits | `/release-check-ca-agent` | **⚡ Standard** · `release-validator` |
| **Team 10** *(24×7 Maintenance)* | Group 3 | **Step 9:** Post-launch production monitoring & incident triage | Monitors `logs/error.log`, triages runtime bugs/CVEs, and escalates fixes back to Team 4 | `/errorlogs-ca-agent`, `/gitlogs-ca-agent` | **🔥 Pro (Hard RCA)** / **🟢 Lite (Log Tail)** · `debugging-analyst` |
| **Team 11** *(Documentation)* | Group 4 | **Step 7:** After Step 6 QA passes | Writes PRDs, engineering handoff dossiers (`docs/handoff.md`), release notes, & stakeholder PPT decks | `/handoff-ca-agent` | **⚡ Standard** · `documentation-sync`, `prd-writer`, `ppt-master` |
| **Team 12** *(Business / Data / Finance)* | Group 4 | **Step 1** (ROI/Budget) & **Step 9** (Growth Analytics) | Evaluates ROI, pricing/budget, risk register, unit economics, and post-launch BI metrics | `/plan-ca-agent` | **🔥 Full-Potential Pro** · `ml-evaluation` |
| **Team 13** *(Marketing / Brand / GEO)* | Group 4 | **Step 1** (if Brand/GTM), **Step 7** (Launch), **Step 9** (Growth) | Brand guidelines, SEO/AEO/GEO (`llms.txt`), Google Play ASO, CRM/social/ad proposals | `/team-ecosystem-ca-agent` | **⚡ Standard** · `claude-seo`, `postiz-app` |
| **Team 14** *(Manual Workflow Guider)* | Orchestrator | **Always-On (Steps 0–9):** From first command to final release | Tracks current step/gate, prevents skipped steps, tells you the exact next command & decision | `/team-ecosystem-ca-agent` | **🟢 Lite/Fast** *(Lightweight Coach)* |

> **Full External Skills Reference:** See **[Agentic-Development-External-Skills-Guide.md](Agentic-Development-External-Skills-Guide.md)** for all parameters (`Rank #1` critical criteria, Trust Tier, Multiple-Times Use, Developer's Choice & Suggest-to-User mode, Working Details, and Team 1–14 ownership tables).

---

## 3. Domain Playbooks: "Which Teams Do I Need for My Project?"

You never need all 14 teams for every project. Use this domain map:

| Project Type | Start Command | Active Teams (Triggered JIT Step-by-Step) | Teams Usually Skipped |
| :--- | :--- | :--- | :--- |
| **SaaS / Multi-Tenant Web App** | `/team-ecosystem-ca-agent saas` | **All 14 Teams** (especially Team 2 RLS, Team 3 UI, Team 4 API/Auth, Team 6 Security, Team 9 Ops) | None (Team 13 optional if internal-only) |
| **E-commerce / Brand / Product** | `/team-ecosystem-ca-agent ecommerce` | **Teams 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14** (heavy Team 3, 12, 13 for brand, pricing, SEO/GEO) | None |
| **Software / Desktop / Mobile App** | `/team-ecosystem-ca-agent app` | **Teams 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14** | Team 12 & 13 (unless commercial launch) |
| **ML / Deep Learning / Data Science** | `/team-ecosystem-ca-agent ml` | **Teams 1, 2, 4, 5, 7, 8, 9, 10, 11, 12, 14** | Team 3 (unless dashboard UI), Team 13 |
| **Agents Creations** | `/team-ecosystem-ca-agent agents` | **Teams 1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 14** (+ADLC evals, MCP/tool contracts) | Team 3 (unless studio UI), Team 13 |
| **LLMs Model Making, Fine-Tuning & Feature Engineering** | `/team-ecosystem-ca-agent llm` | **Teams 1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14** (`docs/llm-fine-tuning.md` + `docs/feature-engineering.md`) | Team 3 (unless eval UI), Team 13 |
| **AI / ML Development** | `/team-ecosystem-ca-agent aiml` | **Teams 1, 2, 4, 5, 7, 8, 9, 10, 11, 12, 14** (`docs/feature-engineering.md`, drift & MLOps) | Team 3 (unless UI), Team 13 |
| **Generative AI Development** | `/team-ecosystem-ca-agent genai` | **Teams 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14** (RAG, multimodal, structured outputs, evals) | Team 13 (unless public GTM) |
| **AI Automations** | `/team-ecosystem-ca-agent automation` | **Teams 1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 14** (webhooks/cron, HITL gates, idempotency, DLQ) | Team 3 (unless builder UI), Team 13 |
| **Computer Vision (CV)** | `/team-ecosystem-ca-agent cv` | **Teams 1, 2, 4, 5, 7, 8, 9, 10, 11, 14** | Team 3 (unless UI), Team 12, Team 13 |
| **Operating System (OS) / Systems** | `/team-ecosystem-ca-agent os` | **Teams 1, 2, 4, 5, 6, 7, 8, 11, 14** (QEMU/VM + memory-safety audits) | Team 3, Team 9 (cloud), Team 10, Team 12, Team 13 |

---

## 4. "In Case of Situation X — Which Team Do I Call?"

Use this quick decision table anytime during development:

| Your Current Situation | Team to Call | Exact Prompt to Type in Chat |
| :--- | :--- | :--- |
| **"I just renamed the folder and want to start."** | Setup + **Team 14** | `activate ca agents` → then `/team-ecosystem-ca-agent` |
| **"I'm not sure about requirements, DB tables, or cost."** | **Team 2 + Team 12** | `/plan-ca-agent` *(or `"activate Team 2 and Team 12 for discovery"`)* |
| **"I want to see and click the UI before building the backend."** | **Team 3 + Team 4 (UI)** | `"activate Team 3 for Step 3 frontend sensory demo"` + `/run-ca-agent` |
| **"UI is approved! I want a Kanban / Google Sheet tracker."** | **Team 1** | `"activate Team 1 for Step 4 Kanban & GSheet CSV export"` + `/dashboard-ca-agent` |
| **"Specs are locked. Now build the real API, DB, and Auth."** | **Team 4** | `/spec-check-ca-agent` → `/testing-ca-agent` → `/tdd-ca-agent` |
| **"I want to check for bugs, security leaks, and code quality."** | **Teams 5 → 6 → 7 → 8** | `"run Step 6 sequential gates (Team 5 -> 6 -> 7 -> 8)"` |
| **"Ready for pitch deck, docs, SEO/GEO, or cloud deploy."** | **Teams 11, 13, 9** | `"activate Team 11 and Team 9 for release packaging and deploy"` |
| **"App crashed or a production bug was reported."** | **Team 10 → Team 4** | `/errorlogs-ca-agent` *(Team 10 triages, Team 4 fixes via TDD)* |
| **"I'm lost—what should I do next?"** | **Team 14** | `"Team 14, what is my current step and next command?"` |

---

## 5. Multi-Developer Same-Repo & Solo ↔ Team Connection Seam

The 14-team `agentic-team-ecosystem` and **Agentic-Development** connect **Solo** and **Multi-Developer Team** workflows at **Step 4 (`APPROVED FEAT-###` in `docs/spec.md` → `TASK-###` in `docs/task.md`)**:

- **Shared Upstream (Steps 0–3):** Team 14, Team 2, Team 12, Team 3, and Team 4 [UI only] establish one shared architecture and `:3000` sensory demo.
- **Step 4 Seam (`Team 1` + `docs/task.md`):** Team 1 decomposes `APPROVED` `FEAT-###` specs into `TASK-###` items with `Mode` (`solo | team`), `Owner`, `Branch` (`feat/FEAT-###-TASK-###-short-slug`), `Depends on`, and **disjoint `Allowed files`**.
- **Step 5 Parallel Build (`Team 4`):** Multiple developers + Team 4 specialists work on separate `TASK-###` branches in the same GitHub repository without conflicts, writing deltas only to their scoped `Related-Agent Memory Lanes` in `docs/memory.md`.
- **Steps 6–9 & Handoffs:** Teams 5–8 gate every PR, **Team 11 + `/handoff-ca-agent`** syncs `docs/handoff.md` between owners (including Solo ↔ Team transitions), and Teams 9–10 deploy and monitor.

> **Full Playbook:** See **[Agentic-Development-Solo-Team-Guide.md](Agentic-Development-Solo-Team-Guide.md)** for the complete GitHub branching/worktree strategy, 4-channel developer sync loop, and risk prevention matrix.