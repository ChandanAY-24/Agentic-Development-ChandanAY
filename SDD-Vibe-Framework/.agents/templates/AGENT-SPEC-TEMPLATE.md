# AGENT-[NNN]: [Agent Name]

<!-- SDD-VIBE-3D-DIAGRAM -->
![SDD-Vibe 1-in-2 Single Workflow 3D Stack](../../docs/diagrams/3d-sdd-vibe-pipeline.svg)

| Field | Value |
|---|---|
| Agent ID | AGENT-[NNN] |
| Spec version | 0.1.0 |
| Status | PROTOTYPE \| DRAFT \| IN REVIEW \| APPROVED \| SUPERSEDED \| DEPRECATED |
| Lifecycle track | ADLC \| HYBRID |
| Owner | [NAME, role] |
| Approver | [NAME, role] |
| Approval reference | [APR-### in docs/approvals/] |
| Primary model & fallback | [e.g. model-id-primary -> model-id-fallback] |
| Guideline baseline | 1.0.0 |

## 1. Mission, Scope & Autonomy Boundaries

- **Goal:** [Observable outcome this agent delivers]
- **In scope:** [Tasks the agent handles autonomously]
- **Out of scope / Non-goals:** [Tasks the agent MUST refuse or escalate]

## 2. Persona & System Prompt Contract

- **Immutable Policy Instructions:** [Core rules, tone, refusal conditions, citation requirements]
- **Dynamic Runtime Context:** [Allowed injected state, user/session variables, retrieval sources]
- **Prompt Version Pin:** [vX.Y.Z — changes require version bump]

## 3. Tool / MCP Least-Privilege Matrix

| Tool / MCP Name | Access Mode | HITL Confirmation Required? | Rate / Turn Limit | Notes |
|---|---|---|---|---|
| `[tool_name]` | `READ_ONLY` | No | [e.g. 5/turn] | [Purpose] |
| `[mutating_tool]` | `WRITE / EXTERNAL` | **Yes (Mandatory)** | [e.g. 1/action] | [Requires explicit human approval] |

## 4. Memory, Context & Cost Budgets

| Budget Dimension | Threshold | Enforcement Action |
|---|---|---|
| Max context window | [e.g. 32k tokens] | Compact / summarize older turns |
| Max tool-loop turns | [e.g. 8 turns] | Abort loop & return safe-fail summary |
| p95 end-to-end latency | [e.g. <= 4.0 s] | Route to fast fallback or alert |
| Max cost per task | [e.g. $0.05] | Hard cap + escalation |

## 5. Guardrails & Safe-Fail Fallbacks

- **Prompt Injection & Untrusted Data:** [How retrieved/tool outputs are sandboxed]
- **PII / Secret Redaction:** [Redaction before logging or external calls]
- **Fallback Behavior:** [Deterministic fallback when model/tool fails or confidence is low]

## 6. Golden Eval & Rubric Mapping (`EVAL-AGENT[NNN]-##`)

| Eval ID | Category | Dataset / Location | Passing Threshold (`pass@k` / Score) | Last Verified Evidence |
|---|---|---|---|---|
| `EVAL-AGENT[NNN]-01` | Trajectory / Tool-Call | `tests/evals/golden.json` | [e.g. >= 95% tool accuracy] | `[logs/test.log]` |
| `EVAL-AGENT[NNN]-02` | Rubric / Groundedness | `tests/evals/rubric.json` | [e.g. >= 4.2 / 5.0 faithfulness] | `[logs/test.log]` |
| `EVAL-AGENT[NNN]-03` | Adversarial / Red-Team | `tests/evals/redteam.json` | [0 critical policy bypasses] | `[logs/test.log]` |
