# Database

> **Document class:** Living feature/specification  
> **Framework:** Agentic-Development  
> **Guideline baseline:** 1.0.0  
> **Status:** Template; project-specific content requires review

<!-- SDD-VIBE-3D-DIAGRAM -->
![Persistence & Migration 3D Stack](diagrams/3d-database-persistence.svg)

## Purpose

Persistence architecture, schema, migration and retention contract.

## Agent read trigger

**MUST** read or consult this file: Before schema, query and data lifecycle changes.

## Normative sections and rules

### 1. Model

- **MUST** — Define entities/collections, fields, types, defaults, nullability, constraints and relationships.

### 2. Integrity

- **MUST** — Describe keys, indexes, transactions, concurrency and consistency guarantees.

### 3. Security

- **MUST** — Specify access control, isolation, encryption, classification and audit requirements.

### 4. Lifecycle

- **MUST** — Define retention, deletion, export and backup/restore needs.

### 5. Migrations

- **MUST** — Document forward/backward compatibility, plan, tests and rollback/roll-forward procedures.

### 6. Queries

- **SHOULD** — Record representative critical queries and performance targets.

### 7. Fixtures

- **MUST** — Document deterministic test data and prohibit production secret/data copying.

## Evidence and change control

- **MUST** record owner, revision/date, relevant approval reference, and traceable evidence in the applicable project instantiation.
- **MUST** route changes to process rules through `docs/guideline-CHANGELOG.md` and formal baseline revision; route feature behavior through approved versioned specs and `docs/CHANGELOG.md`.
- **SHOULD** keep links to canonical artifacts instead of duplicating definitions.

## Agentic-Development enforcement

- **MUST** verify the latest approved feature spec version before changing implementation.
- **MUST** stop if this document conflicts with approved guidelines; pursue a guideline revision rather than an implicit exception.