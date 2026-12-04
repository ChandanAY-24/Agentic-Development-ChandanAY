# Agentic-Development — Universal Custom Slash Commands for ADLC, 14-Team & Hybrid Workflows
### Operational Reference for `.agents/commands/` Across All 4 Hybrid Pipeline Phases

<!-- SDD-VIBE-3D-DIAGRAM -->
![Agentic-Development 1-in-2 Single Workflow 3D Stack](../docs/diagrams/3d-sdd-vibe-pipeline.svg)

**Framework:** Agentic-Development (1-in-2 Single Workflow)  
**Author / Engineering Lead:** Chandan Adhikary  
**Version:** 2.0.0 (Production-Grade Universal Release)  
**Applies to:** Claude Code, Cursor, Windsurf, Antigravity, GitHub Copilot, Codex, Trae, VS Code with AI Agents  

---

## 1. Command Pipeline Overview

All **32** custom slash commands (18 canonical workflow commands + 14 direct `/team-1-ca-agent` .. `/team-14-ca-agent` team commands) carry the `-ca-agent` suffix to prevent collisions with IDE-native commands and map cleanly across the 4-phase **Agentic-Development** pipeline:

```text
+---------------------------------------------------------------------------------+
|                    1-IN-2 SINGLE WORKFLOW COMMAND PIPELINE                      |
+---------------------------------------------------------------------------------+
|  PHASE 1 (Discovery) : /plan-ca-agent --> /task-ca-agent                        |
|  PHASE 2 (Vibe UI)   : /implement-ca-agent (UI) --> /run-ca-agent (:3000 Demo)  |
|  PHASE 3 (Spec+TDD)  : /spec-check-ca-agent --> /testing-ca-agent (RED)         |
|                        --> /tdd-ca-agent (GREEN/REFACTOR)                       |
|  PHASE 4 (Audit)     : /review-ca-agent --> /verify-ca-agent                    |
|                        --> /security-audit-ca-agent --> /release-check-ca-agent |
|  CONTINUOUS TOOLS    : /dashboard-ca-agent | /change-request-ca-agent           |
|                        /errorlogs-ca-agent | /gitlogs-ca-agent | /handoff-ca-agent
|                        /team-ecosystem-ca-agent (Optional 14-Team Orchestrator) |
+---------------------------------------------------------------------------------+
```

---

## 2. Complete 17 Canonical Workflow Commands + 15 Team Commands (32 Total)

| Slash Command | Phase | Operational Purpose & Contract |
|---|---|---|
| `/plan-ca-agent` | Phase 1 | Read-only research, domain & HLD/LLD synthesis, `docs/plan.md` & plan artifact generation. |
| `/task-ca-agent` | Phase 1 | Initializes atomic task entries in `docs/task.md` and `docs/phases.md`. |
| `/run-ca-agent` | Phase 2 & 3 | Starts local dev/backend server, verifies live UI sensory demo (`:3000`) and runtime health. |
| `/spec-check-ca-agent` | Phase 3 | Validates `docs/agents/` (and `docs/features/` if hybrid), `EVAL-AGENT###-##` / `AC-*`, and `docs/spec.md` indexing. |
| `/change-request-ca-agent` | Phase 3 | Impact assessment (`CR-###`) and spec revision before altering `APPROVED` contracts. |
| `/testing-ca-agent` | Phase 3 | Runs targeted test suites; confirms expected `RED` failures before backend implementation. |
| `/tdd-ca-agent` | Phase 3 | Executes Red-Green-Refactor cycle against approved `AC-*` contracts. |
| `/implement-ca-agent` | Phase 2 & 3 | Scope-restricted implementation (UI shell in Phase 2; spec-locked code in Phase 3). |
| `/review-ca-agent` | Phase 4 | Pre-commit diff, lint, and traceability review. |
| `/verify-ca-agent` | Phase 4 | Objective verification scorecard against `AC-*` and `TEST-*` evidence. |
| `/security-audit-ca-agent` | Phase 4 | SAST scan, secret leak detection, and auth/RLS audit. |
| `/release-check-ca-agent` | Phase 4 | Final ship/no-ship gate (`docs/release-checklist.md`, `check_docs.py`, `manifest.py`). |
| `/dashboard-ca-agent` | Continuous | Launches the In-IDE Project-Manager-Dashboard on `http://127.0.0.1:4200`. |
| `/errorlogs-ca-agent` | Continuous | Analyzes `logs/error.log` and `docs/error-tracker.md` for root-cause triage. |
| `/gitlogs-ca-agent` | Continuous | Audits git commits against authorized task IDs and spec references. |
| `/handoff-ca-agent` | Continuous | Generates verifiable engineering handoff dossier (`docs/handoff.md`). |
| `/team-ecosystem-ca-agent` | Continuous (First Choice) | Activates the **first-choice** 14-team `agentic-team-ecosystem` skill step by step across SaaS, E-commerce, Brand, Software, App, ML/DL/DS, CV, and OS builds, triggering Agentic-Development commands at each gate. |
| `/activate-ca-agent` | Step 0 (Setup) | Zero-friction, idempotent workspace activation (`activate ca agents`), IDE adapter sync, and `logs/` hygiene. |

### 2.1 Direct 1:1 Team Commands (`/team-1-ca-agent` .. `/team-14-ca-agent`)

Invoke any single team directly with **JIT isolation** (only that team activates; Teams 1–13 stay dormant unless requested). Every suggestion surfaces the **Rank #1 Best-Stars GitHub Reference**:

| Direct Team Command | Ecosystem Step | Paired Workflow Command(s) | Best Git Reference (Rank #1 Stars Holder) |
|---|---|---|---|
| `/team-1-ca-agent` | Step 4 | `/task-ca-agent`, `/dashboard-ca-agent`, `/change-request-ca-agent` | [`paperclipai/paperclip`](https://github.com/paperclipai/paperclip) (`Tier 2`) |
| `/team-2-ca-agent` | Steps 1–2 | `/plan-ca-agent`, `/spec-check-ca-agent`, `/change-request-ca-agent` | [`upstash/context7`](https://github.com/upstash/context7) (`Tier 1`) |
| `/team-3-ca-agent` | Step 3 | `/run-ca-agent` | [`vercel-labs/agent-skills`](https://github.com/vercel-labs/agent-skills) (`Tier 1`) |
| `/team-4-ca-agent` | Step 3 & Step 5 | `/implement-ca-agent`, `/tdd-ca-agent`, `/run-ca-agent` | [`anthropics/skills`](https://github.com/anthropics/skills) (`Tier 1`) |
| `/team-5-ca-agent` | Step 6a | `/testing-ca-agent`, `/tdd-ca-agent` | [`microsoft/playwright`](https://github.com/microsoft/playwright) (`Tier 1`) |
| `/team-6-ca-agent` | Step 6b | `/security-audit-ca-agent` | [`semgrep/semgrep`](https://github.com/semgrep/semgrep) (`Tier 1`) |
| `/team-7-ca-agent` | Step 6c | `/review-ca-agent`, `/gitlogs-ca-agent` | [`alibaba/open-code-review`](https://github.com/alibaba/open-code-review) (`Tier 2`) |
| `/team-8-ca-agent` | Step 6d | `/verify-ca-agent`, `/spec-check-ca-agent` | [`microsoft/playwright`](https://github.com/microsoft/playwright) (`Tier 1`) |
| `/team-9-ca-agent` | Step 8 | `/release-check-ca-agent` | [`aquasecurity/trivy`](https://github.com/aquasecurity/trivy) (`Tier 1`) |
| `/team-10-ca-agent` | Step 9 | `/errorlogs-ca-agent`, `/gitlogs-ca-agent` | [`gitleaks/gitleaks`](https://github.com/gitleaks/gitleaks) (`Tier 1`) |
| `/team-11-ca-agent` | Step 7 | `/handoff-ca-agent` | [`cathrynlavery/diagram-design`](https://github.com/cathrynlavery/diagram-design) (`Tier 3`) |
| `/team-12-ca-agent` | Step 1 & Step 9 | `/plan-ca-agent`, `/dashboard-ca-agent` | [`recharts/recharts`](https://github.com/recharts/recharts) (`Tier 2`) |
| `/team-13-ca-agent` | Step 1, 7, 9 | `/plan-ca-agent` | [`Auriti-Labs/geo-optimizer-skill`](https://github.com/Auriti-Labs/geo-optimizer-skill) (`Tier 3`) |
| `/team-14-ca-agent` | Steps 0–9 | `/activate-ca-agent`, `/team-ecosystem-ca-agent`, `/handoff-ca-agent`, `/release-check-ca-agent` | [`anthropics/skills`](https://github.com/anthropics/skills) (`Tier 1`) |

### 2.2 Deterministic Skill & Git-Reference Resolver

Run anytime to inspect which exact Mode 1 skills and Rank #1 GitHub references trigger for a command, team, phase, track, or file edit:

```bash
python scripts/resolve_skills.py --command /tdd-ca-agent --track SDLC
python scripts/resolve_skills.py --team team-6
python scripts/resolve_skills.py --file docs/features/001-pos-checkout.md --json
```

---

## 3. Invoking `/team-ecosystem-ca-agent` (First Choice & Custom Features)

- **New Project / Full Feature Build:** `/team-ecosystem-ca-agent saas` (or `ecommerce`, `brand`, `software`, `app`, `agents`, `llm`, `aiml`, `genai`, `automation`, `ml`, `cv`, `os`) — starts Step 0 with Team 14 guiding Steps 0–9 and triggering `/plan-ca-agent`, `/task-ca-agent`, `/run-ca-agent`, `/dashboard-ca-agent`, `/spec-check-ca-agent`, `/testing-ca-agent`, `/tdd-ca-agent`, `/review-ca-agent`, `/security-audit-ca-agent`, and `/release-check-ca-agent` at their exact gates.
- **Jump to a Specific Step:** `/team-ecosystem-ca-agent step-3` (Frontend Sensory Demo) or `/team-ecosystem-ca-agent ml step-5` (TDD & ML Evals).
- **Adding a Custom Feature Mid-Project or Post-Launch:** Run `/change-request-ca-agent` (if altering an `APPROVED` spec), then `/team-ecosystem-ca-agent <feature-or-domain>` so the new feature follows the complete Agentic-Development + external-skill workflow.

---

## 4. Paired External GitHub / Official Skills & Execution Playbooks

- **Curated External Skills Registry:** Follow [`07-curated-external-skills-registry.md`](../.agents/skills/agentic-team-ecosystem/references/07-curated-external-skills-registry.md) (Tier 1–3, Rank #1 per category: [`anthropics/skills`](https://github.com/anthropics/skills), [`vercel-labs/agent-skills`](https://github.com/vercel-labs/agent-skills), [`backnotprop/plannotator`](https://github.com/backnotprop/plannotator), [`cathrynlavery/diagram-design`](https://github.com/cathrynlavery/diagram-design), [`juxtopposed/realtimecolors`](https://github.com/juxtopposed/realtimecolors), [`ibelick/motion-primitives`](https://github.com/ibelick/motion-primitives), [`microsoft/playwright`](https://github.com/microsoft/playwright), [`gitleaks/gitleaks`](https://github.com/gitleaks/gitleaks), [`semgrep/semgrep`](https://github.com/semgrep/semgrep), [`aquasecurity/trivy`](https://github.com/aquasecurity/trivy)).
- **11 Execution Playbooks (`playbooks/*.txt`):** `01-Setup-Project.txt` through `11-Checklist.txt` inside `Agentic-Development-Framework/playbooks/` enforce step-by-step gates for setup, TDD, features, auth, MCP, integrations, QA, debugging, validation, error handling, and release.