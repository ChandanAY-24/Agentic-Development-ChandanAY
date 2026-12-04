# Environments

> **Document class:** Controlled process guideline  
> **Framework:** Agentic-Development  
> **Guideline baseline:** 1.0.0  
> **Status:** Template; project-specific content requires review

<!-- SDD-VIBE-3D-DIAGRAM -->
![CI/CD & Quality Gate Pipeline](diagrams/flow-cicd-devops.svg)

## Purpose

Reproducible environment and configuration register.

## Agent read trigger

**MUST** read or consult this file: During onboarding, tests, integrations and deployment.

## Normative sections and rules

### 1. Matrix

- **MUST** — Describe local, development, test, staging and production scopes as relevant.

### 2. Dependencies

- **MUST** — List runtime versions, system packages, build commands and service URLs as safe placeholders.

### 3. Variables

- **MUST** — Document required env names, validation, owners and secret classification without values.

### 4. Isolation

- **MUST** — Separate production and test access/data; use safe fixtures and permissions.

### 5. Drift

- **MUST** — Validate config consistency and record intentional environment differences.

### 6. Setup

- **MUST** — Provide steps for deterministic local startup and troubleshooting.

### 7. Production data

- **MUST** — Never copy production data to lower environments unless it is anonymized or masked under an approved, documented procedure.

## Evidence and change control

- **MUST** record owner, revision/date, relevant approval reference, and traceable evidence in the applicable project instantiation.
- **MUST** route changes to process rules through `docs/guideline-CHANGELOG.md` and formal baseline revision; route feature behavior through approved versioned specs and `docs/CHANGELOG.md`.
- **SHOULD** keep links to canonical artifacts instead of duplicating definitions.

## Agentic-Development enforcement

- **MUST** keep environment configuration changes that affect behavior traceable to an approved task or CR.
- **MUST** verify the target environment matches the configuration assumed by the approved feature contracts before release.