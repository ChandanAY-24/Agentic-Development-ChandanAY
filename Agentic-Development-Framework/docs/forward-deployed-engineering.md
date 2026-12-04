# Forward Deployed Engineering (FDE)

> **Document class:** Controlled process guideline  
> **Framework:** Agentic-Development  
> **Guideline baseline:** 1.0.0  
> **Status:** Active Standard

<!-- SDD-VIBE-3D-DIAGRAM -->
![SDD-Vibe 1-in-2 Single Workflow 3D Stack](diagrams/3d-sdd-vibe-pipeline.svg)

## Purpose

Govern **Forward Deployed Engineering (FDE)** engagements—where engineers embed directly with a customer or domain team to bridge core platform capabilities and real-world customer environments—using a disciplined **Field-to-Core** loop that prevents brittle one-off "snowflake" codebases.

## Agent read trigger

**MUST** read or consult this file: Whenever the `FDE` overlay is active (customer-embedded deployments, VPC/air-gapped integrations, legacy system adapters, or field-to-core productization). Skip for pure internal/product-only builds.

---

## 1. Zero-Clash Composable Overlay

FDE is an **optional overlay** that wraps `SDLC`, `ADLC`, or `HYBRID` without replacing or clashing with their core rules:
- Core product rules (`docs/constitution.md`, `docs/rules.md`, `docs/security.md`) remain authoritative.
- Customer-specific adapters, configs, and KPIs are isolated in an `FDE-###` engagement brief (`.agents/templates/FDE-ENGAGEMENT-TEMPLATE.md`) and `docs/environments.md` / `docs/connectors.md`.
- Internal product teams never have to fill out FDE artifacts unless an engagement is marked `FDE: Yes`.

---

## 2. The 4-Stage Field-to-Core Loop

### Stage F1: Customer Immersion & KPI Lock (`FDE-DISCOVERY`)
- **MUST** shadow customer operators/domain experts and map real workflows, legacy APIs/ERPs, data silos, and compliance boundaries (e.g., VPC, on-prem, air-gapped, HIPAA, SOC2, GDPR).
- **MUST** define **1–3 measurable customer business KPIs** (e.g., time-to-value, accuracy lift, hours saved) and explicit non-goals in `FDE-###`.

### Stage F2: Rapid Field Sandbox Prototype (`PROTOTYPE`)
- **MUST** deliver a working vertical slice in a customer-representative sandbox (or masked fixture environment) within short cycles.
- **MUST NOT** ingest un-sanitized production customer PII into shared/public repositories or unapproved external LLM endpoints.

### Stage F3: Customer-Environment Hardening (`APPROVED`)
- **MUST** harden the field solution for the customer's actual runtime topology before production cutover:
  - **Identity & Access:** Customer SSO (SAML/OIDC), RBAC/ABAC, and least-privilege service accounts.
  - **Network & Residency:** VPC peering, private endpoints, air-gapped model/dependency bundles, and data residency guarantees.
  - **Resilience & Observability:** Legacy connector retries/circuit-breakers, PII-redacted `logs/`, and SLA/Eval gates (`SDLC` TDD and/or `ADLC` Evals).

### Stage F4: Upstream Productization (Field → Core) & Customer Handoff
- **Anti-Snowflake Rule (MUST):** Before closing an engagement, triage every field-built connector, prompt pattern, or workflow into:
  1. **Core Product Candidate** → Propose upstreaming via `docs/change-control.md` (`CR-###`) so all customers benefit.
  2. **Customer-Only Adapter** → Keep isolated behind clean interfaces/config flags with documented ownership.
- **MUST** execute `/handoff-ca-agent` to deliver a verified customer runbook (`docs/runbook.md`), `docs/handoff.md` transfer record, and KPI verification evidence.

---

## Evidence and change control

- **MUST** record owner, revision/date, relevant approval reference, and traceable evidence in the applicable project instantiation.
- **MUST** route core platform changes discovered in the field through `docs/change-control.md` (`CR-###`) and `docs/guideline-CHANGELOG.md` as applicable.
- **SHOULD** keep links to canonical artifacts instead of duplicating definitions.

## Agentic-Development enforcement

- **MUST** enforce strict tenant/customer data isolation: customer credentials, raw PII, and proprietary schemas **MUST NOT** leak into core framework templates or other customer branches.
- **MUST** verify both technical gates (TDD / ADLC Evals) and customer KPIs before signing off an FDE handoff.
