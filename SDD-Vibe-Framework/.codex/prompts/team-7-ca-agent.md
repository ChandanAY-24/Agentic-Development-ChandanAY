---
description: "Activate Team 7 (Code Review) in agentic-team-ecosystem."
argument-hint: "[diff range or FEAT-###]"
---

# /team-7-ca-agent

<!-- SDD-VIBE-3D-DIAGRAM -->
![14-Team Agentic Ecosystem 3D Topology](../../docs/diagrams/3d-agentic-ecosystem.svg)

**Purpose:** Direct 1:1 invocation of **Team 7: Code Review** under Group 3 (`Step 6c`).

## Paired Workflow Commands & Best Git Reference
- **Paired Commands:** `/review-ca-agent`, `/gitlogs-ca-agent`
- **Playbook:** `.agents/skills/agentic-team-ecosystem/references/03-testing-security-review-qa-ops-teams.md`
- **Best Git Reference (Rank #1 Stars Holder):** [`alibaba/open-code-review`](https://github.com/alibaba/open-code-review) (`Tier 2`)

## Procedure
1. **MUST** read `AGENTS.md`, `.agents/skills/agentic-team-ecosystem/SKILL.md`, and the Team 7 section of `03-testing-security-review-qa-ops-teams.md`.
2. **MUST** activate **only Team 7** and run `python scripts/resolve_skills.py --team team-7`.
3. **MUST** invoke `code-reviewer` (plus `architecture-review`, `api-contract-review`, `database-migration-review` as applicable) to verify diff scope fidelity and maintainability.
4. **MUST** surface [`alibaba/open-code-review`](https://github.com/alibaba/open-code-review) as the Rank #1 GitHub reference for automated code review.

## Stop conditions
**MUST** stop on unapproved scope creep, missing tests, or architectural violations.
