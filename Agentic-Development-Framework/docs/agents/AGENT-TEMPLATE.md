# AGENT-[NNN]: [Agent Name]

| Field | Value |
|---|---|
| Agent ID | AGENT-[NNN] |
| Spec version | 0.1.0 |
| Status | DRAFT — NOT AUTHORIZED FOR PRODUCTION |
| Format | Flat / Modular |
| Track | ADLC |
| Owner | [NAME, role] |
| Approver | [NAME, role] |
| Approval reference | [APR-### in docs/approvals/] |
| Approval date | [YYYY-MM-DD] |
| Related CR | [CR-### or N/A] |
| Product capability | [CAP-### in docs/product.md] |
| PRD requirements | [REQ-### in docs/prd.md] |
| Model pin | [provider/model-id + fallback] |
| Guideline baseline | 1.0.0 |

## 1. Mission, Autonomy Tier & Budgets

- **Autonomy tier:** `READ_ONLY` | `WRITE_WITH_HITL` | `AUTONOMOUS_BOUNDED`
- **Budgets:** max turns, p95 latency, max tokens/run, cost cap.

## 2. Tool & MCP Boundary Matrix

| Tool / MCP Server | Permission | HITL Required? | Rate / Scope Guard |
|---|---|---|---|
| [tool_name] | READ / WRITE | Yes / No | [scope] |

## 3. Guardrails & AI Security (`docs/ai-security.md`)

- Prompt-injection defense, PII redaction, output schema validation, loop-termination guard.

## 4. Evaluation Criteria (`EVAL-AGENT[NNN]-##`)

### EVAL-AGENT[NNN]-01: [Golden / Trajectory / Red-Team Criterion]
- **Given** [context / fixture / adversarial input]
- **When** [agent executes tool loop]
- **Then** [expected trajectory, groundedness, or refusal]

## 5. Eval Verification Matrix

| Eval ID | Test / Harness ID | Dataset / Suite | Threshold |
|---|---|---|---|
| EVAL-AGENT[NNN]-01 | TEST-AGENT[NNN]-01 | [golden/redteam/trajectory] | [e.g. >= 95% pass@1] |
