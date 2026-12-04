# Claude Code Adapter

<!-- SDD-VIBE-3D-DIAGRAM -->
![Cross-IDE Portability Engine 3D Sync Hub](docs/diagrams/3d-cross-ide-portability.svg)

**MUST** obey `AGENTS.md`, then applicable `docs/` policies (`docs/adlc.md`, `docs/ai-security.md`) and `AGENT-###` contracts in `docs/agents/`. **MUST** verify CLI version before creating native skills/hooks/commands under `.claude/`. **MUST** follow the 4-Phase ADLC Pipeline: plan & synthesize domain/autonomy/budget design, validate prompts/tool-loops/trajectories in a sandbox, lock `AGENT-###` contracts, run Golden/Trajectory/Rubric/Red-Team evals (`adlc-evals` & `ai_security_check.py`), and report actual evidence.

Recommended workflow: `activate ca agents` (or `/activate-ca-agent`) after renaming → read `docs/INDEX.md` → inspect task and contract → Phase 1 domain/autonomy/budget plan → Phase 2 prompt & trajectory sandbox → Phase 3 `AGENT-###` contract lock & eval gates → Phase 4 CI-equivalent & AI security checks → report. No native Claude feature is assumed installed.

## Intent & Phase Router (Load On Demand)

Load only the documents, commands, and memory lane needed for the active phase:

| Current Phase / Intent | Read First | Primary Command | Primary Skill | Memory Lane (`docs/memory.md`) |
|---|---|---|---|---|
| **Phase 1: Grilling, Domain & Autonomy** | `docs/INDEX.md`, `docs/adlc.md`, `docs/domains/`, `docs/system-architecture.md` | `/plan-ca-agent`, `/team-ecosystem-ca-agent` | `requirements-analysis` (`grill-me` optional), `task-planner` | Architecture & Domain Lane |
| **Phase 2: Prompt & Trajectory Sandbox** | `docs/design.md`, `docs/plan.md`, `docs/skills.md` | `/run-ca-agent` | `ui-fidelity-review`, `accessibility-auditor` | UI/UX & Sensory Demo Lane |
| **Phase 3: Agent Contract Lock & Evals** | `docs/spec.md`, `docs/agents/` | `/spec-check-ca-agent`, `/tdd-ca-agent` | `spec-validator`, `adlc-evals`, `tdd-enforcer` | Implementation & TDD Lane |
| **Phase 4: AI Security, Review & Ship** | `docs/ai-security.md`, `docs/security.md`, `docs/release-checklist.md` | `/security-audit-ca-agent`, `/release-check-ca-agent` | `security-auditor`, `release-validator` | Security, QA & Release Lanes |
| **Ops & Log Triage** | `docs/error-tracker.md`, `logs/` | `/errorlogs-ca-agent` | `debugging-analyst` | Security, QA & Error Triage Lane |

## Transparency & Universal Skill Rule (0-Confusion)

- **Pin-Point Grilling First:** Never draft `docs/prd.md` or `FEAT-###` while any `CRITICAL` ambiguity or `[ASSUMPTION]` remains unresolved.
- **Zero-Confusion Skill Routing:** Consult `docs/skills.md` (§3) and `.agents/skills/agentic-team-ecosystem/references/07-curated-external-skills-registry.md` (§0) across Core, Antigravity, Vercel, Claude, and GitHub skills. Disclose `Skill | Ecosystem | Why Now | Mode` before activating; never silently load Mode 2/3 skills.
- **Proactive Next Move / Developer Choice (Chat & All Teams):** Always close suggestions or completed turns (including across `Teams 1–14`) with **either** a concrete **Best Next Move (Recommended)** (e.g., exact `/...-ca-agent` command or next edit), **Developer's Choice** options, **or both** together.