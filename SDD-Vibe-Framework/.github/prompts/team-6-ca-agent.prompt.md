---
description: "Activate Team 6 (Security Testing, Pentest & Secrets) in agentic-team-ecosystem."
argument-hint: "[target path, auth, or dependency set]"
---

# /team-6-ca-agent

<!-- SDD-VIBE-3D-DIAGRAM -->
![14-Team Agentic Ecosystem 3D Topology](../../docs/diagrams/3d-agentic-ecosystem.svg)

**Purpose:** Direct 1:1 invocation of **Team 6: Security Testing, Pentest & Secrets** under Group 3 (`Step 6b`).

## Paired Workflow Commands & Best Git Reference
- **Paired Commands:** `/security-audit-ca-agent`
- **Playbook:** `.agents/skills/agentic-team-ecosystem/references/03-testing-security-review-qa-ops-teams.md` & `08-production-security-geo-checklist.md`
- **Best Git Reference (Rank #1 Stars Holder):** [`semgrep/semgrep`](https://github.com/semgrep/semgrep) (`Tier 1`) & [`gitleaks/gitleaks`](https://github.com/gitleaks/gitleaks) (`Tier 1`)

## Procedure
1. **MUST** read `AGENTS.md`, `.agents/skills/agentic-team-ecosystem/SKILL.md`, and the Team 6 section of `03-testing-security-review-qa-ops-teams.md`.
2. **MUST** activate **only Team 6** and run `python scripts/resolve_skills.py --team team-6`.
3. **MUST** run `security-auditor` checks (secrets, SAST, OWASP, auth/RBAC, 2FA & hidden file extension checks) and record findings.
4. **MUST** surface [`semgrep/semgrep`](https://github.com/semgrep/semgrep) / [`gitleaks/gitleaks`](https://github.com/gitleaks/gitleaks) as Rank #1 GitHub security references.

## Stop conditions
**MUST** stop immediately on any secret leak, critical CVE, or auth/privilege bypass.
