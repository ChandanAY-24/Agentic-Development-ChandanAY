# Agent Specifications (`docs/agents/`)
### Canonical Living Agent Contracts, Tool Boundaries & Eval Gates

`docs/agents/` is the **only** canonical location for versioned `AGENT-###` contracts within an `Agentic-Development-Framework` project. A root-level `specs/` directory is not permitted. `docs/spec.md` indexes the current approved version of every agent; it never overrides an individual agent contract.

---

## Supported Layouts (Universal Per-Agent Basis)

1. **Flat Mode:** `docs/agents/NNN-agent-name.md`
2. **Modular Mode (Single-Agent Folder):** `docs/agents/NNN-agent-name/{agent.md, evals.md, safety.md}`
3. **Modular Mode (Multi-Agent Domain Folder):** `docs/agents/<domain>/NNN-agent-name/{agent.md, evals.md, safety.md}`

---

## Lifecycle State Machine

| Status | Meaning | Deployment Permitted? |
| :--- | :--- | :--- |
| **`PROTOTYPE`** | Prompt, tool-loop & trajectory sandbox using masked fixtures. | **Sandbox Only** (no production writes) |
| **`DRAFT`** | Formalizing `AGENT-###` contract, autonomy tiers, and evals. | **Sandbox Only** |
| **`IN REVIEW`** | Submitted for lead & AI-security review. | **No** (evals may be drafted) |
| **`APPROVED`** | Formally signed off; record exists in `docs/approvals/`. | **YES** — strictly this approved version |
| **`SUPERSEDED`** | Replaced by a newer approved version. | **No** (new work forbidden) |
| **`DEPRECATED`** | Agent retired or decommissioned. | Removal work only |

---

## Identifier Traceability Scheme

| Artifact | Pattern | Concrete Example |
| :--- | :--- | :--- |
| **Agent Contract** | `AGENT-###` | `AGENT-001` |
| **Eval Criterion** | `EVAL-AGENT###-##` | `EVAL-AGENT001-01` |
| **Test / Eval Harness** | `TEST-AGENT###-##` | `TEST-AGENT001-01` |

- **MUST** define **Given / When / Then** trajectory and safety criteria for every `EVAL-AGENT###-##`.
- **MUST** map every `EVAL-AGENT###-##` to a `TEST-AGENT###-##` in the eval verification table.
