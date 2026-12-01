# FDE-[NNN]: [Customer / Engagement Name]

<!-- SDD-VIBE-3D-DIAGRAM -->
![SDD-Vibe 1-in-2 Single Workflow 3D Stack](../../docs/diagrams/3d-sdd-vibe-pipeline.svg)

| Field | Value |
|---|---|
| Engagement ID | FDE-[NNN] |
| Underlying Track | SDLC \| ADLC \| HYBRID |
| Stage | F1-DISCOVERY \| F2-SANDBOX \| F3-HARDENING \| F4-HANDOFF |
| Customer / Domain | [Customer / Industry] |
| FDE Lead | [NAME] |
| Customer Sponsor | [NAME, role] |
| Target Time-to-Value | [YYYY-MM-DD -> YYYY-MM-DD] |

## 1. Customer Immersion & Measurable KPIs (Stage F1)

| KPI ID | Business Metric | Baseline | Target | Verification Method |
|---|---|---|---|---|
| `KPI-FDE[NNN]-01` | [e.g. Ticket triage time] | [e.g. 18 min] | [e.g. <= 3 min] | [Shadowing / Prod telemetry] |

## 2. Environment, Network & Compliance Matrix

- **Deployment Topology:** [Cloud SaaS | Dedicated VPC | On-Prem | Air-Gapped]
- **Identity & Access:** [Customer SSO (SAML/OIDC), RBAC roles]
- **Data Residency & Compliance:** [SOC2 / HIPAA / GDPR / PII rules]
- **Legacy Systems / Connectors:** [ERP / CRM / DB endpoints & rate limits]

## 3. Field Sandbox vs. Production Hardening Checklist (Stages F2–F3)

- [ ] Sandbox vertical slice validated with masked/representative customer data
- [ ] Zero raw customer PII or credentials in shared/core repos
- [ ] Customer SSO/RBAC and least-privilege service accounts verified
- [ ] Legacy connector retries, timeouts, and circuit-breakers tested
- [ ] Underlying `SDLC` TDD and/or `ADLC` Eval gates passing (`logs/test.log`)

## 4. Field-to-Core Productization & Handoff Log (Stage F4)

| Field Pattern / Component | Classification | Action / Reference |
|---|---|---|
| `[e.g. SAP OData connector]` | `Core Candidate` | Queue upstream via `CR-###` (`docs/change-control.md`) |
| `[e.g. Custom CSV mapper]` | `Customer-Only Adapter` | Isolated behind config flag; documented in `docs/runbook.md` |

- **Handoff Record:** `[docs/handoff.md]`
- **Customer Runbook:** `[docs/runbook.md]`
