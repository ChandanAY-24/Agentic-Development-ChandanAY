# Developer Intent Brief (Optional — Zero-Drift Anchor)

<!-- SDD-VIBE-3D-DIAGRAM -->
![SDD-Vibe 1-in-2 Single Workflow 3D Stack](../../docs/diagrams/3d-sdd-vibe-pipeline.svg)

> **Purpose:** Capture the developer's exact mental model, core pain points, and non-negotiables in plain language *before* architecture or code—so Solo agents and 14-Team ecosystems build the exact desired product.

| Field | Value |
|---|---|
| Project / Feature | [Name or FEAT-### / AGENT-###] |
| Lifecycle Track | SDLC \| ADLC \| HYBRID |
| FDE Overlay | No \| Yes (FDE-###) |
| Owner | [Developer Name] |
| Chat Thread ID | [main \| FEAT-###] |
| Intent Gate Confirmed | No \| Yes (Option ID) |

## 1. Exact Vision (In Developer's Own Words)

- **What I Want Built:** [1–3 sentences describing the exact product/outcome]
- **How It Should Feel (UX / Agent Personality):** [e.g., fast, minimal, conversational, clinical, enterprise-strict]

## 2. Core Pain Points & Hard Problems to Solve

| Pain Point ID | Real-World Problem / Bottleneck | Why Current Workarounds Fail | Chosen Problem-Solving Approach |
|---|---|---|---|
| `PAIN-01` | [e.g., Manual triage takes 20 min] | [e.g., Static rules miss edge cases] | [e.g., Hybrid UI + triage agent with HITL] |

## 3. Non-Negotiables & Explicit Non-Goals

| Must-Have (Non-Negotiable) | Must-Not-Have (Explicit Non-Goal) |
|---|---|
| [e.g., Sub-2s response, strict RBAC] | [e.g., No complex billing in v1] |

## 4. Target Deployment Environment & Constraints

- **Target Runtime:** [Vercel / Docker / VPS / Cloud / VPC / Air-Gapped]
- **Key Risks / Watchlist:** [e.g., DB migration downtime, LLM token cost, legacy API rate limits]

## 5. Intent-Drift Sign-Off Checkpoints

- [ ] **Phase 1 (Research & Plan):** Mirrored intent & pain points confirmed
- [ ] **Phase 2 (Sensory Demo / Sandbox):** Matches exact mental picture
- [ ] **Phase 4 (Pre-Deploy):** Deployment pre-flight & rollback verified
