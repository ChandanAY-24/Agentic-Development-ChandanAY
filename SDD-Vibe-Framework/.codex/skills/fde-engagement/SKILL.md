---
name: fde-engagement
description: "Guide Forward Deployed Engineering (FDE) Field-to-Core engagements: customer immersion, rapid field sandbox, VPC/air-gap hardening, upstream productization, and handoff."
---

# Skill: fde-engagement

<!-- SDD-VIBE-3D-DIAGRAM -->
![SDD-Vibe 1-in-2 Single Workflow 3D Stack](../../../docs/diagrams/3d-sdd-vibe-pipeline.svg)

**Purpose:** Execute embedded customer engineering cleanly as an optional overlay on top of `SDLC`, `ADLC`, or `HYBRID`—delivering rapid customer value while preventing brittle one-off "snowflake" forks.

## Trigger

- **MUST** invoke when the `FDE` overlay is active (`FDE: Yes` in `docs/phases.md` or `/plan-ca-agent`, `/handoff-ca-agent`).
- Skip on pure internal/product-only projects.

## Inputs

- **MUST** read `AGENTS.md`, `docs/forward-deployed-engineering.md`, `docs/environments.md`, `docs/connectors.md`, and the active `FDE-###` brief (from `.agents/templates/FDE-ENGAGEMENT-TEMPLATE.md`).

## Workflow

1. **Stage F1 — Customer Immersion & KPI Lock:**
   - Map real operator workflows, legacy ERPs/APIs, data residency, and network constraints (VPC, on-prem, air-gapped). Lock 1–3 measurable customer KPIs.
2. **Stage F2 — Rapid Field Sandbox:**
   - Build a vertical slice using `PROTOTYPE` specs and masked/representative fixtures; never expose un-sanitized customer PII to shared repos or unapproved endpoints.
3. **Stage F3 — Customer-Environment Hardening:**
   - Integrate customer SSO/RBAC, private network/air-gapped dependencies, circuit-breakers for legacy APIs, PII-redacted `logs/`, and required `SDLC` TDD / `ADLC` Eval gates.
4. **Stage F4 — Field-to-Core Productization & Handoff:**
   - Triage every field-built pattern into **Core Product Candidate** (queued via `CR-###` in `docs/change-control.md`) vs. **Customer-Only Adapter** (cleanly isolated behind config).
   - Complete `docs/runbook.md` and `docs/handoff.md` via `/handoff-ca-agent`.

## Restrictions

- **MUST NOT** leak customer credentials, proprietary schemas, or raw PII into core framework files or other customer engagements.
- **MUST NOT** leave field-built workarounds undocumented or un-triaged for core upstreaming.
- **MUST NOT** bypass `SDLC` or `ADLC` quality/security gates during rapid field delivery.
