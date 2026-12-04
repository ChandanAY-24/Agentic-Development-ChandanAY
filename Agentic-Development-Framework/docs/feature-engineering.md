# Feature Engineering & Feature Mapping Specification (`docs/feature-engineering.md`)

> **Document class:** Controlled engineering blueprint  
> **Framework:** Agentic-Development  
> **Guideline baseline:** 1.0.0  
> **Status:** Active Standard

<!-- SDD-VIBE-3D-DIAGRAM -->
![Feature Spec Lifecycle & Change Control](diagrams/flow-feature-lifecycle.svg)

## Purpose

Define the canonical **Feature Engineering Catalog**, **Feature Mapping Matrix** (Source → Transform → Store → Model), and leakage/drift guardrails for `llm`, `aiml`, and `ml` domain tracks.

## Agent read trigger

**MUST** read or consult this file when designing, transforming, mapping, or serving ML/LLM features across offline training and online inference pipelines. Skip for pure UI/CRUD features.

---

## 1. Feature Engineering Catalog

| Feature ID | Feature Name | Domain Type | Transformation Logic | Missing / Outlier Policy | Scaling / Encoding |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `FTR-001` | `<example_rolling_7d_avg>` | `Temporal / Aggregation` | `7-day rolling mean grouped by entity_id` | `Fill 0; clip 99th pct` | `StandardScaler` |
| `FTR-002` | `<example_category_embed>` | `Categorical / Embedding` | `Target-encoded or dense embedding` | `UNK token bucket` | `L2-normalized` |
| `FTR-003` | `<example_prompt_token_len>` | `Text / LLM Signal` | `Tokenizer token count before truncation` | `Reject null prompt` | `Log1p` |

---

## 2. Feature Mapping Matrix (Source → Transform → Store → Model)

| Source System / Raw Column | Validation Rule | Transform Pipeline | Engineered Feature (`FTR-###`) | Target Model / Feature Store (Offline & Online) | Owner / SLA |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `<db.events.amount>` | `>= 0, not null` | `pipelines/features/tx_agg.py` | `FTR-001` | `Feast (Parquet + Redis)` → `churn_xgb_v2` | `Team 4 / Daily` |
| `<db.users.segment>` | `enum[A,B,C]` | `pipelines/features/enc.py` | `FTR-002` | `Feast / Vector Store` → `reranker_v1` | `Team 4 / Real-time` |
| `<api.chat.prompt>` | `len <= 32K chars` | `pipelines/features/tok_stats.py` | `FTR-003` | `Telemetry / Eval Store` → `llm_router_v1` | `Team 4 / Online` |

---

## 3. Data Leakage, Skew & Drift Guards

| Guardrail | Requirement | Verification Command / Evidence |
| :--- | :--- | :--- |
| **Point-in-Time Correctness** | Joins strictly use `event_timestamp <= label_timestamp` (zero future leakage) | Unit test in `tests/unit/features/` |
| **Train / Serving Parity** | Identical transform code shared between offline training & online inference | Contract test in `tests/integration/features/` |
| **Schema & Null-Rate Gate** | Schema version pinned; fail pipeline if null rate spikes `> 5%` | `logs/test.log` assertion |
| **Feature Drift Threshold** | Monitor PSI (`< 0.2`) and KS-test p-value (`>= 0.05`) in production | `docs/observability.md` & Team 10 alert |

## Evidence and change control

- **MUST** verify point-in-time correctness and offline/online feature parity with automated unit and integration tests (`logs/test.log`).
- **MUST** route breaking feature schema or mapping changes through `docs/change-control.md` and `/change-request-ca-agent`.

## Agentic-Development enforcement

- **MUST** block promotion of any feature pipeline that exhibits future data leakage, unpinned schema versions, or missing transform parity tests.