# Code Testing

> **Document class:** Controlled process guideline  
> **Framework:** Agentic-Development  
> **Guideline baseline:** 1.0.0  
> **Status:** Template; project-specific content requires review

<!-- SDD-VIBE-3D-DIAGRAM -->
![3D Isometric Testing Pyramid & AC Traceability](diagrams/3d-testing-pyramid.svg)

## Purpose

Project test pyramid and TDD release gate.

## Agent read trigger

**MUST** read or consult this file: Before tests, production changes, bugfix and PR acceptance.

## Normative sections and rules

### 1. TDD sequence

- **MUST** — Derive tests from approved spec, observe targeted failure, implement minimum code, observe passing tests and refactor safely.

### 2. Unit

- **MUST** — Test critical pure logic, validation, boundary and failure behavior.

### 3. Integration

- **MUST** — Test important service, data, queue, auth and external adapter boundaries.

### 4. Contracts

- **MUST** — Test changed API and event contracts where present.

### 5. E2E

- **MUST** — Cover approved critical user journeys including key unhappy paths.

### 6. Security/UX

- **MUST** — Apply privacy, accessibility, performance and security tests proportionate to spec/risk.

### 7. Isolation

- **MUST** — Use deterministic fixtures, reproducible environment and explicit treatment of flaky tests.

### 8. Coverage

- **MUST** — Approve numeric targets by project; 80% overall and 90% changed-code are suggested starting thresholds, not substitute for behavioral tests.

### 9. Traceability

- **MUST** — Link test IDs to criteria and store execution evidence.

### 10. ML

- **MUST** — For ML define dataset leakage checks, reproducibility, offline metrics, robustness, monitoring and regression thresholds.

### 10a. Agent Evals (ADLC)

- **MUST** — For `ADLC` or `HYBRID` tracks, pair deterministic tests with **Golden Dataset, Trajectory, Rubric & Red-Team Evals** (see `docs/adlc.md` and `.agents/skills/adlc-evals/SKILL.md`):
  - **Golden Datasets:** Curate held-out eval cases separate from few-shot/prompt examples.
  - **Trajectory & Tool-Call Evals:** Verify correct tool selection, valid arguments, step budgets, and loop prevention.
  - **Rubric & Groundedness Scoring:** Use calibrated thresholds (`pass@k`, faithfulness, variance bands) rather than brittle exact-string assertions.
  - **Adversarial Red-Teaming:** Test prompt injection, data exfiltration, and unauthorized tool-call resistance before production approval.

### 11. Failures

- **MUST** — Investigate and fix failed blocking tests; no fabricated success or blanket skip.

### 12. Test integrity

- **MUST** — Never weaken, delete, skip or rewrite assertions to make failing code pass; any change to existing tests in a PR requires explicit reviewer acknowledgement.

## Evidence and change control

- **MUST** record owner, revision/date, relevant approval reference, and traceable evidence in the applicable project instantiation.
- **MUST** route changes to process rules through `docs/guideline-CHANGELOG.md` and formal baseline revision; route feature behavior through approved versioned specs and `docs/CHANGELOG.md`.
- **SHOULD** keep links to canonical artifacts instead of duplicating definitions.

## Agentic-Development enforcement

- **MUST** verify the latest approved feature spec version before changing implementation.
- **MUST** stop if this document conflicts with approved guidelines; pursue a guideline revision rather than an implicit exception.