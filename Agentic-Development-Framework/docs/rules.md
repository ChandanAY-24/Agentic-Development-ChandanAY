# Rules

> **Document class:** Controlled process guideline  
> **Framework:** Agentic-Development  
> **Guideline baseline:** 1.0.0  
> **Status:** Template; project-specific content requires review

<!-- SDD-VIBE-3D-DIAGRAM -->
![5-Step Cyclic Loop & Spec-by-Spec Pacing](diagrams/workflow-5step-cyclic-loop.svg)

## Purpose

Enforceable engineering and AI-agent process baseline.

## Agent read trigger

**MUST** read or consult this file: Every session; before planning, editing, review and release.

## Normative sections and rules

### 1. Precedence

- **MUST** — Apply constitution and approved process policies to method; use newest approved feature specification for behavior; resolve contradictions before work.

### 2. Before coding

- **MUST** — Confirm objective, approved feature ID/version, acceptance criteria, task scope, architecture, allowed files and testing plan.
- **MUST** — Synthesize domain knowledge and system design before Step 5 (First Prompting); if not manually provided, ask the AI agent to formulate overall system design during planning and integrate it into Prompt 1.

### 3. TDD

- **MUST** — For production change write/update test assertions from approved criteria, confirm red for intended reason, implement minimal solution, run green, then refactor with regression coverage.

### 4. Change procedure

- **MUST** — Log request with what/why/requester, assess architecture/data/API/tests/timeline, approve and version spec, update tests first, implement, pass gates, record changelog.

### 5. Coding conventions

- **MUST** — Use project-approved formatting, typing, naming and module boundaries; no hard-coded secrets, unsafe suppressed errors, or unreviewed dependency introductions.

### 6. Agent permissions

- **MUST** — Use least privilege; confirm before destructive operations, external messages, account changes, dependency installation or production writes.

### 7. Review

- **MUST** — Require verification against spec, automated checks, security and privacy review appropriate to risk, and authorized PR approval.

### 8. Reproducibility

- **MUST** — Pin dependencies; document environment variables with placeholders; avoid environment-specific undocumented assumptions.

### 9. Exceptions

- **MUST** — Escalate proposed framework changes, test skipping or policy conflicts as guideline revisions; no silent waivers.

### 10. Change isolation

- **SHOULD** — Prefer incremental diffs, protected branches, contract-first APIs and short-lived feature branches.

### 11. Observability

- **SHOULD** — Instrument failures and core flows with privacy-safe structured logs, metrics and tracing where relevant.

### 12. Experiments

- **MAY** — Allow disposable vibe prototypes based on provisional requirements if isolated from production and real sensitive information.

### 13. Development logging

- **MUST** — Always maintain proper log files (`*.log`) during development inside a separate, dedicated `logs/` directory at the project root (`logs/dev.log`, `logs/test.log`, `logs/server.log`, `logs/error.log`).
- **MUST** — Redact secrets, tokens, credentials, and sensitive personal information (PII) before writing to log files.
- **MUST NOT** — Dump unorganized log files, test traces, or server dumps into the project root or source code directories.

### 14. Staged web application development

- **MUST** — For website and web application development, do not attempt to build all features at once.
- **MUST** — Follow strict staged progression: first build the frontend (UI components, layouts, responsive design, mock/client state, interactive controls); verify design, functionalities, and features completely during a live demo run (`/run-ca-agent`); only after demo approval proceed to backend endpoints, persistent databases, security hardening, and maintenance.

### 15. Proactive next-move suggestions

- **SHOULD** — Whenever offering suggestions or concluding a task in chat (including across `Teams 1–14`), proactively provide **either** the **Best Next Move** for the project (concrete action/command and rationale), **Developer's Choice** alternatives, **or both** together so the developer retains full decision control.

## Evidence and change control

- **MUST** record owner, revision/date, relevant approval reference, and traceable evidence in the applicable project instantiation.
- **MUST** route changes to process rules through `docs/guideline-CHANGELOG.md` and formal baseline revision; route feature behavior through approved versioned specs and `docs/CHANGELOG.md`.
- **SHOULD** keep links to canonical artifacts instead of duplicating definitions.

## Agentic-Development enforcement

- **MUST** stop implementation when no `APPROVED` feature version authorizes the requested behavior.
- **MUST** write and run failing tests mapped to approved ACs before production code.