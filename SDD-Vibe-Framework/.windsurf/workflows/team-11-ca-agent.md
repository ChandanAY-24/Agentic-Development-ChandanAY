---
description: "Activate Team 11 (Documentation: Docs, PRD & PPT) in agentic-team-ecosystem."
argument-hint: "[docs scope or handoff target]"
---

# /team-11-ca-agent

<!-- SDD-VIBE-3D-DIAGRAM -->
![14-Team Agentic Ecosystem 3D Topology](../../docs/diagrams/3d-agentic-ecosystem.svg)

**Purpose:** Direct 1:1 invocation of **Team 11: Documentation (Docs, PRD & PPT)** under Group 4 (`Step 7`).

## Paired Workflow Commands & Best Git Reference
- **Paired Commands:** `/handoff-ca-agent`
- **Playbook:** `.agents/skills/agentic-team-ecosystem/references/04-docs-business-marketing-teams.md`
- **Best Git Reference (Rank #1 Stars Holder):** [`cathrynlavery/diagram-design`](https://github.com/cathrynlavery/diagram-design) (`Tier 3`)

## Procedure
1. **MUST** read `AGENTS.md`, `.agents/skills/agentic-team-ecosystem/SKILL.md`, and the Team 11 section of `04-docs-business-marketing-teams.md`.
2. **MUST** activate **only Team 11** and run `python scripts/resolve_skills.py --team team-11`.
3. **MUST** synchronize `docs/INDEX.md`, `docs/memory.md`, `docs/handoff.md`, and `docs/CHANGELOG.md` (`documentation-sync`).
4. **MUST** surface [`cathrynlavery/diagram-design`](https://github.com/cathrynlavery/diagram-design) as the Rank #1 GitHub reference when generating HTML+SVG diagrams.

## Stop conditions
**MUST** stop if `python scripts/check_docs.py` reports unresolved doc or traceability errors.
