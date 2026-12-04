---
description: "Activate Team 4 (Core Dev, BaaS, AI/RAG/CV/ML & OS) in agentic-team-ecosystem."
argument-hint: "[FEAT-### or TASK-###]"
---

# /team-4-ca-agent

<!-- SDD-VIBE-3D-DIAGRAM -->
![14-Team Agentic Ecosystem 3D Topology](../../docs/diagrams/3d-agentic-ecosystem.svg)

**Purpose:** Direct 1:1 invocation of **Team 4: Core Dev, BaaS, AI/RAG/CV/ML & OS** under Group 2 (`Step 3 [UI]` & `Step 5 [Core TDD]`).

## Paired Workflow Commands & Best Git Reference
- **Paired Commands:** `/implement-ca-agent`, `/tdd-ca-agent`, `/run-ca-agent`
- **Playbook:** `.agents/skills/agentic-team-ecosystem/references/02-discovery-design-dev-teams.md`
- **Best Git Reference (Rank #1 Stars Holder):** [`anthropics/skills`](https://github.com/anthropics/skills) (`Tier 1`) & [`upstash/context7`](https://github.com/upstash/context7) (`Tier 1`)

## Procedure
1. **MUST** read `AGENTS.md`, `.agents/skills/agentic-team-ecosystem/SKILL.md`, and the Team 4 section of `02-discovery-design-dev-teams.md`.
2. **MUST** activate **only Team 4** and run `python scripts/resolve_skills.py --team team-4`.
3. **MUST** enforce `APPROVED` `FEAT-###` spec lock and Red-Green-Refactor TDD (`tdd-enforcer`) for all Step 5 backend/AI/CV/OS code, logging outputs to `logs/`.
4. **MUST** surface [`anthropics/skills`](https://github.com/anthropics/skills) / [`upstash/context7`](https://github.com/upstash/context7) as Rank #1 GitHub references.

## Stop conditions
**MUST** stop on unapproved specs, missing failing tests before implementation, or security/secret violations.
