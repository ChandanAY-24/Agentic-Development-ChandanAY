# Plan

> **Document class:** Living feature/specification  
> **Framework:** Agentic-Development  
> **Guideline baseline:** 1.0.0  
> **Status:** Template; project-specific content requires review

<!-- SDD-VIBE-3D-DIAGRAM -->
![Feature Spec Lifecycle & Change Control](diagrams/flow-feature-lifecycle.svg)

## Purpose

Short cycle discovery and prototype plan for Vibe Coding.

## Agent read trigger

**MUST** read or consult this file: Before experiments, major pivots and production promotion.

## Normative sections and rules

### 1. Problem and outcome

- **MUST** — Record problem, users, pain points, success indicators, assumptions and intended prototype outcome.

### 2. Scope

- **MUST** — List MVP capabilities, explicit non-goals, boundaries and what remains unvalidated.

### 3. Prototype contract

- **MUST** — Choose initial user flows, UI direction, constraints, stack assumptions and demo acceptance observations.

### 4. Milestones

- **MUST** — Sequence discovery, prototype, evaluation, formalization, testing, review and production promotion.

### 5. Experiment controls

- **MUST** — Keep prototype work separate from approved production scope; avoid sensitive data and irreversible integrations.

### 6. Iteration evidence

- **SHOULD** — Document screenshots, feedback, rejected hypotheses and next actions.

### 7. Approval

- **MUST** — Obtain explicit approval before making exploratory features part of the production baseline.

### 8. Time-box

- **MUST** — Give each prototype loop a time-box and end it with a keep, discard or formalize decision recorded in `docs/decision-log.md`.

## Evidence and change control

- **MUST** record owner, revision/date, relevant approval reference, and traceable evidence in the applicable project instantiation.
- **MUST** route changes to process rules through `docs/guideline-CHANGELOG.md` and formal baseline revision; route feature behavior through approved versioned specs and `docs/CHANGELOG.md`.
- **SHOULD** keep links to canonical artifacts instead of duplicating definitions.

## Agentic-Development enforcement

- **MAY** use provisional decisions in an isolated prototype, clearly marked `DRAFT`; **MUST** formalize and approve production-bound behavior before shipping.
- **MUST** time-box each prototype loop and end it with an explicit keep/discard/formalize decision.