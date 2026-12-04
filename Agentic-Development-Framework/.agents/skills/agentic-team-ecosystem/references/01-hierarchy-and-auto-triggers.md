# 01 — Ecosystem Hierarchy, Auto-Triggers & Manual Workflow Guider (Team 14)

<!-- SDD-VIBE-3D-DIAGRAM -->
![14-Team Agentic Ecosystem 3D Topology](../../../../docs/diagrams/3d-agentic-ecosystem.svg)

## 1. Multi-Tier Agentic Hierarchy

```text
Developer (Human Authority & Final Sign-Off)
 └── Main Agent (Ecosystem Orchestrator)
      ├── Team 14: Manual Workflow Guider Agent (Always-On Developer Coach)
      ├── Group 1 Main Agent: Strategy, Research & Project Management
      │    ├── Team 1 Coordinator & Sub-Agents (Project & Task Manager / Kanban / GSheet)
      │    └── Team 2 Coordinator & Sub-Agents (Research / REA / Architecture / Evals)
      ├── Group 2 Main Agent: Design & Core Build
      │    ├── Team 3 Coordinator & Sub-Agents (Frontend Design / Brand UI-UX / Copy)
      │    └── Team 4 Coordinator & Sub-Agents (Dev / BaaS / AI-RAG-CV-ML / OS / Security-First Skills)
      ├── Group 3 Main Agent: Verification, Security, QA & Operations
      │    ├── Team 5 Coordinator & Sub-Agents (Testing: Unit / Alpha / Beta / White-Black-Grey / API)
      │    ├── Team 6 Coordinator & Sub-Agents (Security Testing / Pentest / Secrets)
      │    ├── Team 7 Coordinator & Sub-Agents (Code Review)
      │    ├── Team 8 Coordinator & Sub-Agents (Quality Assurance)
      │    ├── Team 9 Coordinator & Sub-Agents (Deployment Ops / Scaling / Sharding)
      │    └── Team 10 Coordinator & Sub-Agents (24x7 Maintenance & Vulnerability Escalation)
      └── Group 4 Main Agent: Documentation, Business & Marketing
           ├── Team 11 Coordinator & Sub-Agents (Documentation: PPT / DOCS / PRD)
           ├── Team 12 Coordinator & Sub-Agents (Business & Data Analyst + Finance Management Agent: ROI / Budget / Cost / Risk)
           └── Team 13 Coordinator & Sub-Agents (Marketing / Brand / SEO-AEO-GEO / CRM)
```

### Cross-Harness Granularity (Claude, Codex, Antigravity, Cursor, Windsurf, Copilot)
- **Claude Code:** Synced via `scripts/sync_ide_adapters.py --ides claude` into `.claude/skills/agentic-team-ecosystem/` and `.claude/commands/team-ecosystem-ca-agent.md`; supports native subagent delegation per Group/Team.
- **Antigravity:** Discovers `.agents/skills/agentic-team-ecosystem/` and `.agents/workflows/team-ecosystem-ca-agent.md`; supports `invoke_subagent` / `swarm` per Group Main Agent.
- **Codex / OpenCode / Cursor / Windsurf / Copilot:** Reads canonical `.agents/` assets or synced adapters (`.cursor/commands/`, `.windsurf/workflows/`, `.github/prompts/`). When native subagents are unavailable, the host agent assumes the active Group/Team persona sequentially per step.

---

## 2. Just-In-Time (JIT) Team Trigger Schedule & Domain Matrix

> [!IMPORTANT]
> **Never Trigger All Teams at Once:** The domain table below lists which teams are *eligible* for a project type—**NOT** teams that run simultaneously. Every team (Teams 1–13) stays **DORMANT** until either the **Developer explicitly requests it** or **confirms a Team Activation Notice** at its exact step below.

### Exact "When Which Team Triggers" Schedule (Steps 0–9)

| Step | Exact Trigger Moment (Prerequisite Gate) | Team(s) Eligible to Trigger | Conditionality (Domain-Dependent) |
|---|---|---|---|
| **Step 0** | On `/team-ecosystem-ca-agent` start | **Main Agent + Team 14** (Guider) | Always active as lightweight coordinator |
| **Step 1** | After Step 0 domain classification + confirmation | **Team 2** (Research), **Team 12** (Business/Finance), **Team 13** (Marketing) | **Team 12** if ROI/budget needed; **Team 13** only if Brand/Product/E-commerce/SaaS GTM |
| **Step 2** | After Step 1 discovery sign-off + confirmation | **Team 2** (Architecture, HLD/LLD, DB, Diagrams) | Needed for architecture & `FEAT-###` spec planning |
| **Step 3** | After Step 2 architecture sign-off + confirmation | **Team 3** (UI/UX Design) + **Team 4 [UI only]** | **Team 3** skipped for headless/OS/pure-ML unless dashboard UI requested |
| **Step 4** | **Immediately after Step 3 UI Demo approval** + confirmation | **Team 1** (PM / Kanban & GSheet CSV export) | Triggered right after Frontend/Interface Demo approval |
| **Step 5** | After `FEAT-###` is `APPROVED` + `APR-###` locked + confirmation | **Team 4** (Core Backend / AI / CV / OS under TDD) | Strictly one `FEAT-###` at a time (`Red -> Green -> Refactor`) |
| **Step 6** | After Step 5 unit tests pass (notify between each gate) | **Team 5** (Test) → **Team 6** (Security) → **Team 7** (Review) → **Team 8** (QA) | **Sequential** (one team at a time); **Team 6** mandatory if auth/PII/OS/web |
| **Step 7** | After Step 6 QA gate passes + confirmation | **Team 11** (Docs/PPT/PRD) + **Team 13** (SEO/AEO/GEO/Ads) | **Team 13** only if public-facing Brand/E-commerce/SaaS |
| **Step 8** | After Step 7 docs/release checklist ready + confirmation | **Team 9** (Deployment Ops: Docker/Cloud/Scaling) | Triggered only when deploying to staging/production |
| **Step 9** | After Step 8 production deploy is live + confirmation | **Team 10** (24×7 Maintenance) + **Team 12/13** (Growth) | Optional post-launch; escalates CVEs/bugs back to Team 4 |

### Domain Eligibility Matrix (Eligible Teams, Activated JIT)

| Project Type | Eligible Teams (Activated JIT Only) | Domain-Specific Deliverables |
|---|---|---|
| **SaaS** | Teams 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14 | Multi-tenancy, billing/subscriptions, RBAC, API gateway, onboarding, SaaS metrics |
| **E-commerce** | Teams 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14 | Catalog/cart/checkout, payment gateways, inventory, SEO/AEO/GEO, CRM/WhatsApp/social |
| **Brand / Product / Service** | Teams 1, 2, 3, 11, 12, 13, 14 (+4/9 if web) | Brand discovery, identity system, packaging, proposal & payment breakdown, ads/posters |
| **Software Development** | Teams 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14 | Clean modular architecture, CLI/GUI/API contracts, CI/CD, release packaging |
| **App Development (Mobile/Desktop)** | Teams 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14 | Responsive/native UI, offline/sync, store compliance, device/E2E testing |
| **ML / Deep Learning / Data Science** | Teams 1, 2, 4, 5, 7, 8, 9, 10, 11, 12, 14 | Data pipelines, EDA, feature engineering, training/fine-tuning, RAG/LangGraph, model evals & drift |
| **Agents Creations (`agents`)** | Teams 1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 14 (+3 if UI) | Agent topology, MCP/tool contracts, ADLC behavioral specs, trajectory/rubric evals, safety guardrails |
| **LLMs Model Making, Fine-Tuning, Features Engineering & Mapping (`llm`)** | Teams 1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14 | `docs/llm-fine-tuning.md`, `docs/feature-engineering.md`, SFT/LoRA/QLoRA/DPO, tokenization, feature mapping & evals |
| **AI / ML Development (`aiml`)** | Teams 1, 2, 4, 5, 7, 8, 9, 10, 11, 12, 14 | Classical ML & DL pipelines, `docs/feature-engineering.md`, train/val/test hygiene, drift & MLOps |
| **Generative AI Development (`genai`)** | Teams 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14 | RAG, multimodal generation, prompt/context engineering, structured outputs, LLM-as-judge & cost/latency evals |
| **AI Automations (`automation`)** | Teams 1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 14 (+3 if UI) | Event/webhook/cron AI workflows, HITL approval gates, idempotency, retry/DLQ, MCP connectors & audit logs |
| **Computer Vision (CV)** | Teams 1, 2, 4, 5, 7, 8, 9, 10, 11, 14 | Dataset labeling/augmentation, detection/segmentation/VLM pipelines, FPS/latency benchmarks |
| **Operating System (OS) / Systems** | Teams 1, 2, 4, 5, 6, 7, 8, 11, 14 | Kernel/scheduler/MMU/driver LLD, HAL, QEMU/VM test harness, memory-safety & privilege audits |

### 1:1 Slash Command ↔ Team ↔ Step ↔ Best Git Reference Matrix

| Direct Team Command | Paired Workflow Command(s) | Ecosystem Step | Playbook Reference | Rank #1 Best-Stars Git Reference |
|---|---|---|---|---|
| `/team-1-ca-agent` | `/task-ca-agent`, `/dashboard-ca-agent`, `/change-request-ca-agent` | Step 4 | `02-discovery-design-dev-teams.md` & `06-kanban-gsheet-and-token-ops.md` | [`paperclipai/paperclip`](https://github.com/paperclipai/paperclip) (`Tier 2`) |
| `/team-2-ca-agent` | `/plan-ca-agent`, `/spec-check-ca-agent`, `/change-request-ca-agent` | Steps 1–2 | `02-discovery-design-dev-teams.md` | [`upstash/context7`](https://github.com/upstash/context7) (`Tier 1`) |
| `/team-3-ca-agent` | `/run-ca-agent` | Step 3 | `02-discovery-design-dev-teams.md` | [`vercel-labs/agent-skills`](https://github.com/vercel-labs/agent-skills) (`Tier 1`) |
| `/team-4-ca-agent` | `/implement-ca-agent`, `/tdd-ca-agent`, `/run-ca-agent` | Step 3 & Step 5 | `02-discovery-design-dev-teams.md` | [`anthropics/skills`](https://github.com/anthropics/skills) (`Tier 1`) |
| `/team-5-ca-agent` | `/testing-ca-agent`, `/tdd-ca-agent` | Step 6a | `03-testing-security-review-qa-ops-teams.md` | [`microsoft/playwright`](https://github.com/microsoft/playwright) (`Tier 1`) |
| `/team-6-ca-agent` | `/security-audit-ca-agent` | Step 6b | `08-production-security-geo-checklist.md` | [`semgrep/semgrep`](https://github.com/semgrep/semgrep) (`Tier 1`) |
| `/team-7-ca-agent` | `/review-ca-agent`, `/gitlogs-ca-agent` | Step 6c | `03-testing-security-review-qa-ops-teams.md` | [`alibaba/open-code-review`](https://github.com/alibaba/open-code-review) (`Tier 2`) |
| `/team-8-ca-agent` | `/verify-ca-agent`, `/spec-check-ca-agent` | Step 6d | `03-testing-security-review-qa-ops-teams.md` | [`microsoft/playwright`](https://github.com/microsoft/playwright) (`Tier 1`) |
| `/team-9-ca-agent` | `/release-check-ca-agent` | Step 8 | `08-production-security-geo-checklist.md` | [`aquasecurity/trivy`](https://github.com/aquasecurity/trivy) (`Tier 1`) |
| `/team-10-ca-agent` | `/errorlogs-ca-agent`, `/gitlogs-ca-agent` | Step 9 | `03-testing-security-review-qa-ops-teams.md` | [`gitleaks/gitleaks`](https://github.com/gitleaks/gitleaks) (`Tier 1`) |
| `/team-11-ca-agent` | `/handoff-ca-agent` | Step 7 | `04-docs-business-marketing-teams.md` | [`cathrynlavery/diagram-design`](https://github.com/cathrynlavery/diagram-design) (`Tier 3`) |
| `/team-12-ca-agent` | `/plan-ca-agent`, `/dashboard-ca-agent` | Step 1 & Step 9 | `04-docs-business-marketing-teams.md` | [`recharts/recharts`](https://github.com/recharts/recharts) (`Tier 2`) |
| `/team-13-ca-agent` | `/plan-ca-agent` | Step 1, 7, 9 | `04-docs-business-marketing-teams.md` | [`Auriti-Labs/geo-optimizer-skill`](https://github.com/Auriti-Labs/geo-optimizer-skill) (`Tier 3`) |
| `/team-14-ca-agent` | `/activate-ca-agent`, `/team-ecosystem-ca-agent`, `/handoff-ca-agent`, `/release-check-ca-agent` | Steps 0–9 | `01-hierarchy-and-auto-triggers.md` | [`anthropics/skills`](https://github.com/anthropics/skills) (`Tier 1`) |

---

## 3. Team 14 — Manual Workflow Guider Agent

**Role:** Dedicated **First-to-Last Suggestion, Brain-Agnostic Model Router & Guidance Agent** for the Developer (powered by `.agents/skills/workflow-deployment-guider/SKILL.md` and `docs/model-compatibility.md`). Never lets the Developer or multi-team ecosystem drift from the Developer's exact desired thoughts—regardless of whether the session runs on a closed-weight or open-weight **NLP, LLM, VLM, or VVLM** brain.

### Responsibilities
1. **Intent-Mirroring & Pain-Point Anchor:** At Step 0–1, mirror the Developer's exact vision and core pain points into `.agents/templates/DEVELOPER-INTENT-BRIEF.md` (optional, non-blocking) and check for intent drift at every gate.
2. **Minimum-Version, Parameter & Capability Gatekeeper:** At Step 0, validate the active brain (Gemini, Claude, OpenAI, DeepSeek, Qwen, Kimi, Mistral, Llama, Gemma, GLM, etc.) against `docs/model-compatibility.md`—checking minimum model version, parameter floor (`>= 14B` Lean / `>= 32B` Standard / `>= 70B` or frontier MoE Full), context window (`>= 32K`), and local quantization (`>= Q4_K_M` / `FP8`). Warn before Step 5 TDD if the active brain is below floor.
3. **NLP Intent-to-Command & Modality-Aware Routing:**
   - **NLP Translation:** Translate natural-language prompts (`dashboard`, `project dashboard`, `activate ca agents`, etc.) into exact `*-ca-agent` slash commands without losing spec traceability.
   - **VLM/VVLM vs. Text-Only Fallback:** Route Stage A visual UI/diagram inspection to vision-capable VLM/VVLM models when available, and automatically fall back to Playwright/DOM accessibility trees and structured diffs when running text-only LLMs.
4. **Auto-Effort & Lean / Standard / Full Tier Advisor:** When the Developer has not explicitly set a model effort or tier, automatically adjust effort per step/command (`low/lean` for intake, `dashboard`, `activate`, `gitlogs`; `medium/standard` for UI/coding; `high/full` for `/plan-ca-agent`, `/tdd-ca-agent`, `/security-audit-ca-agent`, `/verify-ca-agent`) and log optimized telemetry via `python scripts/log_telemetry.py` (with `effort`, `cachedTokens`, and zero-token skip).
5. **Single-Voice Ranked Suggestion Card:** Synthesize findings from active teams (Research, Design, Planning, Build, Testing/Evals, Deployment) into **one** concise card (Top 1–3 options, 1 recommended default, top pain-point/risk, and 1 exact next command)—never letting 14 teams spam conflicting advice.
6. **Track-Aware & Phase-Aware:** Adapt suggestions to `SDLC`, `ADLC`, `HYBRID`, and `FDE` across Research, Design, Planning, Prototyping, Build, Testing, and Live Deployment.
7. **Developer Report Format:**
   - `Step & Status`: e.g., `Step 3 (Frontend Sensory Demo) — Ready for Visual Review`
   - `Active Brain & Modality`: e.g., `Model / Tier / Modality (NLP | LLM | VLM | VVLM) — Floor OK`
   - `Intent & Pain-Point Check`: `Aligned with DEVELOPER-INTENT-BRIEF` (or exact drift flagged)
   - `What Was Done`: Bullet summary with file links.
   - `Top Suggestion & Next Command`: Ranked default + exact command (`/plan-ca-agent`, `/run-ca-agent`, `/testing-ca-agent`, `/release-check-ca-agent`).
   - `Blockers / Questions`: Any unresolved ambiguity requiring Developer input.