---
description: "Activate Team 2 (Research, REA, Architecture & Evals) in agentic-team-ecosystem."
argument-hint: "[domain, HLD/LLD, or FEAT-###]"
---

# /team-2-ca-agent

<!-- SDD-VIBE-3D-DIAGRAM -->
![14-Team Agentic Ecosystem 3D Topology](../../docs/diagrams/3d-agentic-ecosystem.svg)

**Purpose:** Direct 1:1 invocation of **Team 2: Research, REA, Architecture & Evals** under Group 1 (`Steps 1–2`).

## Paired Workflow Commands & Best Git Reference
- **Paired Commands:** `/plan-ca-agent`, `/spec-check-ca-agent`, `/change-request-ca-agent`
- **Playbook:** `.agents/skills/agentic-team-ecosystem/references/02-discovery-design-dev-teams.md`
- **Best Git Reference (Rank #1 Stars Holder):** [`upstash/context7`](https://github.com/upstash/context7) (`Tier 1`) & [`backnotprop/plannotator`](https://github.com/backnotprop/plannotator) (`Tier 2`)

## Procedure
1. **MUST** read `AGENTS.md`, `.agents/skills/agentic-team-ecosystem/SKILL.md`, and the Team 2 section of `02-discovery-design-dev-teams.md`.
2. **MUST** activate **only Team 2** and run `python scripts/resolve_skills.py --team team-2`.
3. **MUST** complete domain research, `requirements-analysis` grilling (`0` `CRITICAL` ambiguities), HLD/LLD/DB architecture, and `FEAT-###` spec planning.
4. **MUST** surface `upstash/context7` (live docs) or `backnotprop/plannotator` (visual plan review) as Rank #1 GitHub references when external tooling is needed.

## Stop conditions
**MUST** stop on unresolved `CRITICAL` ambiguities or unverified domain/regulatory assumptions.
