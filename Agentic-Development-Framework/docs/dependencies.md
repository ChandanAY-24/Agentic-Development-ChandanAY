# Dependencies

> **Document class:** Controlled process guideline  
> **Framework:** Agentic-Development  
> **Guideline baseline:** 1.0.0  
> **Status:** Template; project-specific content requires review

<!-- SDD-VIBE-3D-DIAGRAM -->
![5-Tier System Architecture & Clean Layers 3D](diagrams/3d-system-architecture.svg)

## Purpose

Third-party software and vendor governance.

## Agent read trigger

**MUST** read or consult this file: When adding or updating libraries/services.

## Normative sections and rules

### 1. Inventory

- **MUST** — List package/service, version, origin, purpose and owner.

### 2. Versions

- **MUST** — Use lockfiles and supported runtime compatibility checks.

### 3. Security

- **MUST** — Check security advisories, licenses, provenance and transitive risks.

### 4. Review

- **MUST** — Require approval for unplanned framework/vendor changes.

### 5. Updates

- **MUST** — Define routine and urgent patch cadence, verification and rollback.

### 6. SBOM

- **SHOULD** — Create software bill of materials and source attestations for critical releases.

### 7. Costs

- **SHOULD** — Track external API quotas, renewal and exit constraints.

### 8. Package verification

- **MUST** — Before installing any AI-suggested package, verify that it exists in the official registry, comes from the intended publisher and is not a typosquatted or hallucinated name.

## Evidence and change control

- **MUST** record owner, revision/date, relevant approval reference, and traceable evidence in the applicable project instantiation.
- **MUST** route changes to process rules through `docs/guideline-CHANGELOG.md` and formal baseline revision; route feature behavior through approved versioned specs and `docs/CHANGELOG.md`.
- **SHOULD** keep links to canonical artifacts instead of duplicating definitions.

## Agentic-Development enforcement

- **MUST** add, upgrade or remove dependencies only within an approved task, recording licence and security review evidence.
- **MUST** raise a CR when a dependency change alters approved behavior or an API/data contract.