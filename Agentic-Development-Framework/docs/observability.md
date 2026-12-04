# Observability

> **Document class:** Controlled process guideline  
> **Framework:** Agentic-Development  
> **Guideline baseline:** 1.0.0  
> **Status:** Template; project-specific content requires review

<!-- SDD-VIBE-3D-DIAGRAM -->
![CI/CD & Quality Gate Pipeline](diagrams/flow-cicd-devops.svg)

## Purpose

Production metrics, logs, tracing and alerting.

## Agent read trigger

**MUST** read or consult this file: Before deployment and at incident response.

## Normative sections and rules

### 1. Signals

- **MUST** — Define critical logs, metrics, traces and correlation IDs appropriate to architecture.

### 2. Objectives

- **MUST** — Document service indicators, target thresholds and alert thresholds where applicable.

### 3. Privacy

- **MUST** — Redact secrets and sensitive data; define retention and access permissions.

### 4. Alerts

- **MUST** — Assign owner, routing, severity, thresholds and response runbook.

### 5. Verification

- **MUST** — Exercise key telemetry and alerts in staging or safe conditions.

### 6. LLM, ML & AgentOps

- **MUST** — Where relevant track evaluation drift, error rates, input/output risk and model/token cost.
- **MUST** — For `ADLC` / `HYBRID` agents, log span-level trace metadata (prompt version, model ID, tool/MCP calls, token usage, p95 latency, and HITL escalation triggers) with all secrets and PII redacted.
- **SHOULD** — Sample production trajectories for online evals and feed recurring failure modes back into the golden eval dataset.

### 7. Development logging

- **MUST** — Maintain proper development log files (`*.log`) inside a dedicated `logs/` directory at the project root (`logs/dev.log`, `logs/test.log`, `logs/server.log`, `logs/error.log`).
- **MUST** — Pipe server runtime, test runner execution, and diagnostic dumps into their corresponding log files in `logs/`.
- **MUST** — Sanitize all credentials, tokens, and PII before writing to disk.
- **MUST** — Preserve `logs/.gitkeep` in version control while ignoring `logs/*.log` files in `.gitignore`.

## Evidence and change control

- **MUST** record owner, revision/date, relevant approval reference, and traceable evidence in the applicable project instantiation.
- **MUST** route changes to process rules through `docs/guideline-CHANGELOG.md` and formal baseline revision; route feature behavior through approved versioned specs and `docs/CHANGELOG.md`.
- **SHOULD** keep links to canonical artifacts instead of duplicating definitions.

## Agentic-Development enforcement

- **MUST** instrument metrics and alerts required by approved `NFR-FEAT###-##` entries before release.
- **MUST** link production alerts to the feature and AC they protect.