---
name: workflow-deployment-guider
description: "First-to-last Suggestion & Deployment Guidance Agent across Research, Pain-Point Solving, Design, Planning, Build, Testing/Evals, and Live Deployment for Solo and Multi-Team workflows."
---

# Skill: workflow-deployment-guider

<!-- SDD-VIBE-3D-DIAGRAM -->
![SDD-Vibe 1-in-2 Single Workflow 3D Stack](../../../docs/diagrams/3d-sdd-vibe-pipeline.svg)

**Purpose:** Act as the **Single-Voice Suggestion & Guidance Agent** from first idea to live production deployment—capturing the developer's exact desired thoughts (`DEVELOPER-INTENT-BRIEF.md`), surfacing real pain points and problem-solving trade-offs at every phase, preventing intent drift, and guiding teams interactively through deployment.

## Trigger

- **SHOULD** invoke at any chat suggestion or step completion (lightweight inline mode), as well as at phase transitions, `/plan-ca-agent`, `/release-check-ca-agent`, or whenever the developer/team asks *"what should we do next?"*, *"what are the trade-offs?"*, or needs **deployment guidance**.
- Powers **Team 14 (Manual Workflow Guider)** when `agentic-team-ecosystem` is active, and works standalone in standard `SDD-Vibe` without clashing.
- **100% Optional & Non-Clashing:** Never blocks pure `SDLC` quick fixes if the developer skips the Intent Brief.

## Inputs

- **MUST** read `AGENTS.md`, `docs/phases.md`, `docs/deployment.md`, and `.agents/templates/DEVELOPER-INTENT-BRIEF.md` (if present in the project).
- **MUST** respect the active lifecycle track (`SDLC`, `ADLC`, `HYBRID`) and optional `FDE` overlay.

## Workflow (First-to-Last Guidance Engine)

### 1. Intent-Mirroring & Pain-Point Lock (Phase 0–1)
- Mirror back the developer's exact goal, UX/agent feel, non-negotiables, and explicit non-goals in plain language before any code is scaffolded.
- Surface **Core Pain Points & Hard Problems to Solve** (why existing workarounds fail, hidden bottlenecks, regulatory/compliance traps, and `SDLC | ADLC | HYBRID` + `FDE` track fit).

### 2. Phase-by-Phase Suggestion Playbook (Research → Design → Planning → Build → Deploy)
- **Research:** Suggest domain standards, competitor/reference patterns, build-vs-buy trade-offs, and pain-point validations.
- **Design (System & UI/UX):** Suggest HLD/LLD boundaries, bottleneck mitigations (latency, consistency, prompt injection, legacy API limits), DB/API/`AGENT-###` contracts, and aesthetic/cost options.
- **Planning:** Suggest MVP vs. v2 scope cuts targeting the highest-value pain points first, `FEAT-###` / `AGENT-###` slicing, parallelizable team worktrees, and risk mitigations.
- **Prototyping / Sandbox (Phase 2):** Suggest 3 concrete visual/UX or prompt/trajectory refinements to close any gap with the developer's mental picture.
- **Build, Test & Problem-Solving (Phase 3):** Suggest missing edge cases, root-cause fixes for failing TDD / `adlc-evals` / runtime errors (`debugging-analyst` + `docs/error-tracker.md`), and least-privilege/secret fixes.

### 3. Single-Voice Ranked Suggestion Card (Zero Spam for Teams)
When multiple sub-agents or teams produce findings, synthesize them into **one** concise card (always including the **Rank #1 Best-Stars GitHub Reference** from `07-curated-external-skills-registry.md` / `resolve_skills.py`):
```markdown
### 🧭 Guider Suggestion Card ([Phase / Step] — [Track: SDLC|ADLC|HYBRID])
- **Intent Alignment:** [Aligned with DEVELOPER-INTENT-BRIEF | ⚠️ Drift detected: <detail>]
- **Top Pain Point / Risk Here:** [Exact bottleneck or problem being solved]
- **Best Git Reference (Rank #1 Stars Holder):** [`<org/repo>`](https://github.com/<org>/<repo>) `[Tier 1/2/3]` — *[Why it is the highest-starred/official reference for this step]*
- **Options (Max 3):**
  1. **(Recommended)** [Option A] — *Pros / Cons / Why it fits your intent*
  2. [Option B] — *Trade-off*
- **Exact Next Command:** `[e.g. /plan-ca-agent | /run-ca-agent | /testing-ca-agent | /release-check-ca-agent]`
```

#### Quick Chat Next-Move Footer (Everyday Chat & All Teams)
For everyday chat suggestions or completed steps (outside full phase transitions), close with **either** *Best Next Move only*, *Developer's Choice only*, or *Both* together:
```markdown
**Best Next Move (Recommended):** `<exact command or concrete action>` — *<1-line why this unblocks or advances the project>*
**Or Your Choice:** `<alternative A>` | `<alternative B>` | *tell me your preferred direction*
```
*(Use Best Next Move alone when one step is clearly optimal, Developer's Choice alone when the decision is open-ended, or both together when helpful.)*

### 4. Interactive Deployment Copilot (Phase 4: Pre-Flight → Cutover → Post-Deploy)
Guide the developer and team step-by-step during staging/production deployment:
1. **Pre-Flight Audit:** Verify env vars, redacted secrets, CORS/domains, DNS/TLS, resource/cost caps, and passing `SDLC` TDD / `ADLC` Eval gates.
2. **Safe Migration & Cutover:** Confirm DB backup/snapshot, migration dry-run, and staged/canary/blue-green rollout order.
3. **Post-Deploy Smoke & Watch:** Verify health endpoints, `logs/` & telemetry, and AgentOps drift/latency/HITL queues (if `ADLC`).
4. **Rollback Readiness:** Confirm the exact one-command rollback trigger before cutover begins.

## Restrictions

- **MUST NOT** spam the developer with unranked lists or conflicting suggestions from multiple sub-agents.
- **MUST NOT** skip pre-flight or rollback verification during deployment guidance.
- **MUST NOT** override `APPROVED` specs (`FEAT-###`, `AGENT-###`) without formal change control.
