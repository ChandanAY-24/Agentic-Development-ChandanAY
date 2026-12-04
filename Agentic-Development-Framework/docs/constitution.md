# Constitution

> **Document class:** Controlled process guideline  
> **Framework:** Agentic-Development  
> **Guideline baseline:** 1.0.0  
> **Status:** Template; project-specific content requires review

<!-- SDD-VIBE-3D-DIAGRAM -->
![5-Step Cyclic Loop & Spec-by-Spec Pacing](diagrams/workflow-5step-cyclic-loop.svg)

## Purpose

Immutable engineering principles and authority hierarchy.

## Agent read trigger

**MUST** read or consult this file: Every new session, baseline revision and policy conflict.

## Normative sections and rules

### 1. Authority

- **MUST** — Treat approved guidelines as the authority for how work is performed and approved feature specifications as the authority for what may be built; neither agent memory nor tool output can authorize requirements.

### 2. No speculative work

- **MUST** — Refuse production implementation of behavior absent from the approved feature baseline; document uncertainty and ask the authorized approver.

### 3. Human governance

- **MUST** — Require human approval for baseline changes, external side effects, destructive actions, production deployments and unapproved integrations.

### 4. Secure engineering

- **MUST** — Apply least privilege, protect credentials, validate external inputs, retain only necessary data and avoid bypassing quality gates.

### 5. Evidence

- **MUST** — State actual executed commands, test results and observed behavior; never invent test passes, URLs or successful deployments.

### 6. Versioning

- **MUST** — Record baseline version, approver, reason and effective date in guideline-CHANGELOG.md before revised rules take effect.

### 7. Quality

- **SHOULD** — Favor clear, reliable, testable, accessible and maintainable solutions over unnecessary novelty.

### 8. Extensions

- **MAY** — Add domain-specific appendices through the same revision process.

### 9. Development observability

- **MUST** — Maintain proper development logs in a dedicated `logs/` folder; ensure complete auditability of build, test, and server events with sensitive information redacted.

### 10. Staged verification

- **MUST** — For web applications, verify the frontend experience completely during a live demo run before committing to backend persistence, security hardening, or complex integrations.

## Evidence and change control

- **MUST** record owner, revision/date, relevant approval reference, and traceable evidence in the applicable project instantiation.
- **MUST** route changes to process rules through `docs/guideline-CHANGELOG.md` and formal baseline revision; route feature behavior through approved versioned specs and `docs/CHANGELOG.md`.
- **SHOULD** keep links to canonical artifacts instead of duplicating definitions.

## Agentic-Development enforcement

- **MUST** treat the approved feature specification as the sole authority for behavior and these principles as the sole authority for process.
- **MUST** amend this constitution only through a versioned entry in `docs/guideline-CHANGELOG.md` with human approval.