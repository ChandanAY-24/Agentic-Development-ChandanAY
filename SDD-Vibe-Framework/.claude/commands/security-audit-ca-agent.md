---
description: "Perform approved scans/review, record vulnerabilities, severity and remediation."
argument-hint: "[scope: path, service or dependency set]"
---

# /security-audit-ca-agent

<!-- SDD-VIBE-3D-DIAGRAM -->
![Defense-in-Depth Security 3D Stack](../../docs/diagrams/3d-security-defense.svg)

**Purpose:** Perform approved scans/review, record vulnerabilities, severity and remediation.

## When to run

**MUST** invoke only for a task whose intent and permissions match this command.

## Inputs

- **MUST** capture task ID, goal, guideline baseline, applicable approved spec/version, acceptance IDs and allowed files.
- **MUST** identify required tools and human approval for destructive, external or production effects.

## Procedure

1. **MUST** read `AGENTS.md`, `docs/security.md`, and `docs/ai-security.md` (for `agents`, `llm`, `aiml`, `genai`, `automation`, `cv`, or `HYBRID`/`ADLC` tracks).
2. **MUST** inspect existing artifacts and identify missing approvals or conflicts.
3. **MUST** perform only the approved operation: Perform approved scans/review, record vulnerabilities, severity and remediation.
   - **Skill Trigger:** Invoke `security-auditor` (`.agents/skills/security-auditor/SKILL.md`).
   - **Automated Scanner:** Run `python scripts/ai_security_check.py` when present and pipe findings to `logs/test.log`.
4. **MUST** run applicable objective checks; never invent execution results.
5. **MUST** report changed files, actual results, deviations and next authorized action.

## Ecosystem Team Mapping (Optional JIT)
- **Step & Team:** `Step 6b` → **Team 6** (`/team-6-ca-agent`) | **Playbook:** `.agents/skills/agentic-team-ecosystem/references/08-production-security-geo-checklist.md`
- **Best Git Reference (Rank #1):** [`semgrep/semgrep`](https://github.com/semgrep/semgrep) (`Tier 1`) & [`gitleaks/gitleaks`](https://github.com/gitleaks/gitleaks) (`Tier 1`)

## Stop conditions

**MUST** stop on an unauthorized feature, baseline conflict, credential exposure, failed blocking gate, or missing approval.