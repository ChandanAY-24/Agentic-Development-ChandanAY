---
description: "Activate Team 10 (24x7 Maintenance & Vulnerability Escalation) in agentic-team-ecosystem."
argument-hint: "[log path, CVE, or incident]"
---

# /team-10-ca-agent

<!-- SDD-VIBE-3D-DIAGRAM -->
![14-Team Agentic Ecosystem 3D Topology](../../docs/diagrams/3d-agentic-ecosystem.svg)

**Purpose:** Direct 1:1 invocation of **Team 10: 24×7 Maintenance & Vulnerability Escalation** under Group 3 (`Step 9`).

## Paired Workflow Commands & Best Git Reference
- **Paired Commands:** `/errorlogs-ca-agent`, `/gitlogs-ca-agent`
- **Playbook:** `.agents/skills/agentic-team-ecosystem/references/03-testing-security-review-qa-ops-teams.md`
- **Best Git Reference (Rank #1 Stars Holder):** [`gitleaks/gitleaks`](https://github.com/gitleaks/gitleaks) (`Tier 1`)

## Procedure
1. **MUST** read `AGENTS.md`, `.agents/skills/agentic-team-ecosystem/SKILL.md`, and the Team 10 section of `03-testing-security-review-qa-ops-teams.md`.
2. **MUST** activate **only Team 10** and run `python scripts/resolve_skills.py --team team-10`.
3. **MUST** triage production logs (`debugging-analyst`), separate scanner noise from app regressions, and escalate fixes to Team 4 via `docs/error-tracker.md`.
4. **MUST** surface [`gitleaks/gitleaks`](https://github.com/gitleaks/gitleaks) as the Rank #1 GitHub reference for ongoing secret/log hygiene.

## Stop conditions
**MUST** stop and escalate immediately on active credential exposure or production data-loss risk.
