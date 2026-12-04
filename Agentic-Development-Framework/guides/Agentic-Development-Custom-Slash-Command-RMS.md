# Complete Guide: Role-Based Retail Management System (RMS) Using Agentic-Development & 1:1 Team Slash Commands

<!-- SDD-VIBE-3D-DIAGRAM -->
![Agentic-Development 1-in-2 Single Workflow 3D Stack](../docs/diagrams/3d-sdd-vibe-pipeline.svg)

**Framework:** Agentic-Development (1-in-2 Single Workflow: Visual Prototype + Spec-Driven Development & TDD)  
**Reference Project:** OmniMart Role-Based Retail Management System (RMS)  
**Commands Covered:** All 32 `*-ca-agent` commands (18 canonical workflow + 14 direct `/team-1-ca-agent` .. `/team-14-ca-agent` commands)  
**Target Audience:** Founders, store owners, product managers, and engineers — explained clearly with exact commands, deterministic skill triggers (`scripts/resolve_skills.py`), Rank #1 Best-Stars GitHub references, and `"In Case of Scenario..."` playbooks.

---

## 1. Plain-English Overview: Building a Retail System Like Opening a Real Store

Imagine launching a real retail store chain:
1. You **don't** buy cash registers and stock shelves before deciding what you sell, how tax/GST works, and who holds the store keys (**Phase 1: Discovery & Architecture**).
2. You **build a clickable mock POS & inventory dashboard** so cashiers and store managers can test scanning items, applying discounts, and printing receipts on screen before connecting real payment gateways or databases (**Phase 2: Frontend Sensory Demo**).
3. Once the screens are approved, you **lock strict business rules** (e.g., *never oversell stock below 0*, *cashiers cannot issue manager overrides*) with automated tests first (**Phase 3: Spec Lock & Red-Green-Refactor TDD**).
4. Finally, you **audit security, verify receipts/taxes, deploy safely, and monitor 24×7** for barcode/network glitches or stock sync issues (**Phase 4: Audit, Ship & 24×7 Care**).

---

## 2. Retail Roles (RBAC — Who Can Do What?)

| Retail Role | Plain-English Job | Allowed Actions | Strictly Blocked From |
|---|---|---|---|
| **Store Owner / Admin** | Business & IT Owner | Manage stores, tax rules, staff roles, pricing policies, audit logs | Modifying finalized tax invoices without a credit note |
| **Store Manager** | Floor & Operations Lead | Approve refunds/voids, stock adjustments, supplier POs, shift reports | Changing global tax rules or deleting audit trails |
| **Cashier (POS)** | Front-Counter Checkout | Scan SKUs, apply approved promos, take card/cash/UPI, print receipts | Issuing unapproved discounts, editing SKU cost, or voiding past shifts |
| **Inventory Clerk** | Warehouse & Stockroom | Receive PO deliveries, barcode labeling, stock counts, low-stock alerts | Accessing customer payment tokens or profit margins |
| **Accountant** | Finance & Compliance | Export GST/VAT ledgers, reconcile daily POS settlements, supplier payouts | Altering live inventory quantities or cashier permissions |
| **Customer** | Shopper | View digital receipts, loyalty points, and return eligibility | Viewing other customers' orders or supplier pricing |

---

## 3. End-to-End RMS Lifecycle (1:1 Command ↔ Team Flow)

```mermaid
%%{init: {'flowchart': {'curve': 'basis', 'padding': 16, 'nodeSpacing': 24, 'rankSpacing': 38}}}%%
flowchart TB
    classDef s0 fill:#1e293b,stroke:#94a3b8,stroke-width:1.5px,color:#f8fafc;
    classDef s1 fill:#0f172a,stroke:#38bdf8,stroke-width:1.5px,color:#f8fafc;
    classDef s2 fill:#2e1065,stroke:#c084fc,stroke-width:1.5px,color:#faf5ff;
    classDef s3 fill:#082f49,stroke:#0284c7,stroke-width:1.5px,color:#f0f9ff;
    classDef s4 fill:#064e3b,stroke:#34d399,stroke-width:2px,color:#ecfdf5;

    S0["`**Step 0: Activate & Guide**
/activate-ca-agent + /team-14-ca-agent`"]:::s0
    S1["`**Steps 1–2: Retail Discovery, HLD/LLD & Tax/RBAC**
/plan-ca-agent + /team-2-ca-agent + /team-12-ca-agent`"]:::s1
    S2["`**Step 3–4: Clickable POS UI Demo & Kanban**
/run-ca-agent + /team-3-ca-agent -> /task-ca-agent + /team-1-ca-agent`"]:::s2
    S3["`**Step 5: Lock FEAT-001 & Atomic Stock TDD**
/spec-check-ca-agent -> /tdd-ca-agent -> /implement-ca-agent + /team-4-ca-agent`"]:::s3
    S4["`**Steps 6–9: Test, Security, Review, Ship & Care**
/team-5 -> /team-6 -> /team-7 -> /team-8 -> /team-9 -> /team-10`"]:::s4

    S0 --> S1 --> S2 --> S3 --> S4
```

---

## 4. Step-by-Step Retail Build Playbook (Steps 0–9)

| Step | Exact Commands to Run | Active Team(s) | Retail Deliverable | Rank #1 Best-Stars Git Reference |
|---|---|---|---|---|
| **Step 0** | `/activate-ca-agent` & `/team-14-ca-agent` | Team 14 | Sync IDE adapters, verify `logs/`, classify track (`SDLC` or `HYBRID` if AI demand forecasting) | [`anthropics/skills`](https://github.com/anthropics/skills) (`Tier 1`) |
| **Step 1** | `/plan-ca-agent` & `/team-2-ca-agent` (+ `/team-12-ca-agent`, `/team-13-ca-agent`) | Teams 2, 12, 13 | Grill POS/inventory/GST/offline rules (`requirements-analysis`), unit economics, GTM | [`upstash/context7`](https://github.com/upstash/context7) (`Tier 1`) |
| **Step 2** | `/plan-ca-agent` & `/spec-check-ca-agent` | Team 2, Team 8 | HLD/LLD (`docs/system-architecture.md`), DB schema (`stores`, `skus`, `orders`, `stock_ledger`), `FEAT-001` | [`backnotprop/plannotator`](https://github.com/backnotprop/plannotator) (`Tier 2`) |
| **Step 3** | `/run-ca-agent` & `/team-3-ca-agent` | Team 3, Team 4 [UI] | Clickable POS checkout, barcode scan mock, receipt preview on `:3000` (`ui-fidelity-review`, `accessibility-auditor`) | [`vercel-labs/agent-skills`](https://github.com/vercel-labs/agent-skills) (`Tier 1`) |
| **Step 4** | `/task-ca-agent` & `/team-1-ca-agent` | Team 1 | Break approved RMS scope into atomic `TASK-###` entries in `docs/task.md` + Kanban export | [`paperclipai/paperclip`](https://github.com/paperclipai/paperclip) (`Tier 2`) |
| **Step 5** | `/tdd-ca-agent`, `/implement-ca-agent` & `/team-4-ca-agent` | Team 4, Team 5 | Write failing `RED` tests for `AC-FEAT001-01` (atomic stock decrement), then implement transactional API | [`mattpocock/skills`](https://github.com/mattpocock/skills) (`Tier 2`) |
| **Step 6a** | `/testing-ca-agent` & `/team-5-ca-agent` | Team 5 | Run unit, API contract, and E2E POS checkout tests (`logs/test.log`) | [`microsoft/playwright`](https://github.com/microsoft/playwright) (`Tier 1`) |
| **Step 6b** | `/security-audit-ca-agent` & `/team-6-ca-agent` | Team 6 | Audit RBAC (Cashier vs. Manager void), payment webhook signatures, secrets, SQLi | [`semgrep/semgrep`](https://github.com/semgrep/semgrep) (`Tier 1`) |
| **Step 6c** | `/review-ca-agent` & `/team-7-ca-agent` | Team 7 | Diff scope review, `api-contract-review`, `database-migration-review` | [`alibaba/open-code-review`](https://github.com/alibaba/open-code-review) (`Tier 2`) |
| **Step 6d** | `/verify-ca-agent` & `/team-8-ca-agent` | Team 8 | Final `AC-FEAT001-*` scorecard, WCAG keyboard checkout audit, latency check | [`microsoft/playwright`](https://github.com/microsoft/playwright) (`Tier 1`) |
| **Step 7** | `/handoff-ca-agent` & `/team-11-ca-agent` | Team 11, Team 14 | Update `docs/memory.md`, `docs/handoff.md`, store operator runbook, architecture diagrams | [`cathrynlavery/diagram-design`](https://github.com/cathrynlavery/diagram-design) (`Tier 3`) |
| **Step 8** | `/release-check-ca-agent` & `/team-9-ca-agent` | Team 9, Team 14 | Pre-flight env/secrets check, DB migration dry-run, container CVE scan, rollback plan | [`aquasecurity/trivy`](https://github.com/aquasecurity/trivy) (`Tier 1`) |
| **Step 9** | `/errorlogs-ca-agent`, `/gitlogs-ca-agent` & `/team-10-ca-agent` | Team 10 | 24×7 POS error log triage, secret hygiene, regression test escalation to Team 4 | [`gitleaks/gitleaks`](https://github.com/gitleaks/gitleaks) (`Tier 1`) |

### Checking Exact Triggered Skills Anytime

```bash
python scripts/resolve_skills.py --command /tdd-ca-agent --track SDLC
python scripts/resolve_skills.py --team team-6
python scripts/resolve_skills.py --file docs/features/001-pos-checkout.md
```

---

## 5. "In Case of Scenario..." Retail Playbook

1. **Scenario: Two cashiers scan the last item in stock simultaneously.**
   - **Commands:** `/tdd-ca-agent` + `/team-4-ca-agent`
   - **Action:** Write a failing concurrency test (`AC-FEAT001-02`: `SELECT ... FOR UPDATE` or optimistic version check ensures 1 succeeds and 1 receives `409 OUT_OF_STOCK`), then implement in Step 5.
2. **Scenario: Government GST/VAT rate changes mid-quarter.**
   - **Commands:** `/change-request-ca-agent` + `/team-2-ca-agent`
   - **Action:** Never hardcode or silently edit `APPROVED` tax specs. Issue `CR-###`, assess impact on historical invoices (immutable) vs. new orders, get approval, then run `/tdd-ca-agent`.
3. **Scenario: Store Wi-Fi drops during peak checkout.**
   - **Commands:** `/errorlogs-ca-agent` + `/team-10-ca-agent`
   - **Action:** Separate network timeout traces from app 5xx bugs in `logs/error.log`, record in `docs/error-tracker.md`, and escalate idempotent offline queue sync to Team 4 (`/team-4-ca-agent`).
