# Agentic-Development Guide: First-to-Last Suggestion & Deployment Guidance Agents

> **Goal:** Build the *exact* product in the developer's mind—from **Research & Pain-Point Solving** through **Design, Planning, Prototyping, Build, Testing/Evals, and Live Deployment**—for both **Solo** and **Multi-Team** workflows, with **zero clashes** and full flexibility.

<!-- SDD-VIBE-3D-DIAGRAM -->
![CI/CD & Quality Gate Pipeline](../docs/diagrams/flow-cicd-devops.svg)

---

## 1. What Makes a Suggestion / Guidance Agent Actually Work?

Most AI coding assistants fail developers in three ways:
1. **They jump straight into code** without confirming the developer's exact mental model or the real-world pain point being solved.
2. **In multi-agent/team mode, they spam** conflicting advice from 5–10 sub-agents at once.
3. **They disappear at deployment**, leaving the developer with a static checklist instead of interactive Pre-Flight → Cutover → Smoke → Rollback guidance.

`Agentic-Development` solves all three using **`workflow-deployment-guider`** (`.agents/skills/workflow-deployment-guider/SKILL.md`), **`DEVELOPER-INTENT-BRIEF.md`**, and **Team 14** (`agentic-team-ecosystem`):

| Principle | How It Works in Agentic-Development |
|---|---|
| **Intent-Mirroring** | Before writing specs or code, mirror back *What I Want Built*, *How It Should Feel*, *Core Pain Points (`PAIN-##`)*, *Non-Negotiables*, and *Non-Goals*. |
| **Single-Voice Synthesis** | In Team mode (or 14-team ecosystem), only **one** Guider synthesizes all team inputs into a single **Ranked Suggestion Card** (Max 3 options, 1 recommended default, 1 exact command). |
| **Chat Next-Move & Developer Choice** | Across everyday chat turns and **all 14 Teams**, close suggestions or completed steps with **either** a concrete **Best Next Move (Recommended)**, **Developer's Choice** options, **or both** together. |
| **Pain-Point First** | Every suggestion explicitly names the bottleneck or failure mode it solves—never generic "best practice" fluff. |
| **Intent-Drift Guard** | At every phase gate (Demo, Spec Lock, Pre-Deploy), compare what was built against `DEVELOPER-INTENT-BRIEF.md`. |
| **Zero-Clash Flexibility** | 100% optional. Works across `SDLC`, `ADLC`, `HYBRID`, and `FDE` without adding overhead to quick tasks. |

---

## 2. First-to-Last Guidance Across Every Phase

| Phase | What the Suggestion Agent Focuses On | Concrete Output |
|---|---|---|
| **0–1. Research & Pain-Point Discovery** | Real operator pain points, why existing workarounds fail, compliance/regulations, build-vs-buy, and `SDLC \| ADLC \| HYBRID` + `FDE` fit. | `DEVELOPER-INTENT-BRIEF.md` + `PAIN-##` table |
| **1b. Design (System & UI/UX)** | HLD/LLD boundaries, bottleneck solutions (latency, DB consistency, prompt injection, legacy API limits), DB/API/`AGENT-###` contracts, UX feel. | Ranked architecture & UX options + recommended default |
| **1c. Planning** | MVP vs. v2 cuts targeting top pain points first, `FEAT-###` / `AGENT-###` slicing, parallelizable team worktrees (`docs/task.md`). | Bounded plan + risk watchlist |
| **2. Sensory Demo / Sandbox** | 3 concrete visual/UX refinements (`:3000`) or prompt/trajectory fixes to match the developer's exact mental picture. | Intent-Drift Check before locking specs |
| **3. Build, Test & Problem-Solving** | Missing edge cases, root-cause fixes for failing TDD / `adlc-evals` / runtime errors (`debugging-analyst`), secret/RBAC hardening. | Green `logs/test.log` + `verify-ca-agent` |
| **4. Live Deployment Copilot** | Interactive 4-stage cutover: **Pre-Flight** → **Safe Migration/Secrets** → **Staged Cutover** → **Smoke/AgentOps Watch & One-Command Rollback**. | Zero-surprise production launch + `docs/handoff.md` |

---

## 3. How Multi-Team Guidance Works Without Clashing

When running with multiple developers or the 14-team `agentic-team-ecosystem`:
1. **Team 14 is the Single Voice:** Research (Team 2), Design (Team 3), Dev (Team 4), QA/Security (Teams 5–8), and Deployment Ops (Team 9) report findings internally; **Team 14** formats them into one **Guider Suggestion Card**.
2. **Disjoint Ownership:** Team members work on isolated `feat/FEAT-###-TASK-###-*` branches/worktrees (`docs/agents.md`) so suggestions never collide with concurrent edits.
3. **Interactive Deployment (Team 14 + Team 9):** During `/release-check-ca-agent`, Team 9 executes read-only Pre-Flight checks first, Team 14 presents the Cutover & Rollback Card for human sign-off, and only then does deployment proceed.