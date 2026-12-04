---
description: "Activate Team 8 (Quality Assurance) in agentic-team-ecosystem."
argument-hint: "[FEAT-### or release gate]"
---

# /team-8-ca-agent

<!-- SDD-VIBE-3D-DIAGRAM -->
![14-Team Agentic Ecosystem 3D Topology](../../docs/diagrams/3d-agentic-ecosystem.svg)

**Purpose:** Direct 1:1 invocation of **Team 8: Quality Assurance** under Group 3 (`Step 6d`).

## Paired Workflow Commands & Best Git Reference
- **Paired Commands:** `/verify-ca-agent`, `/spec-check-ca-agent`
- **Playbook:** `.agents/skills/agentic-team-ecosystem/references/03-testing-security-review-qa-ops-teams.md`
- **Best Git Reference (Rank #1 Stars Holder):** [`microsoft/playwright`](https://github.com/microsoft/playwright) (`Tier 1`)

## Procedure
1. **MUST** read `AGENTS.md`, `.agents/skills/agentic-team-ecosystem/SKILL.md`, and the Team 8 section of `03-testing-security-review-qa-ops-teams.md`.
2. **MUST** activate **only Team 8** and run `python scripts/resolve_skills.py --team team-8`.
3. **MUST** verify every acceptance criterion (`spec-validator`, `accessibility-auditor`, `performance-profiler`, `documentation-sync`) against real observed results.
4. **MUST** surface [`microsoft/playwright`](https://github.com/microsoft/playwright) as the Rank #1 GitHub reference for deterministic QA verification.

## Stop conditions
**MUST** stop if any `AC-FEAT###-##` or `NFR` budget fails verification.
