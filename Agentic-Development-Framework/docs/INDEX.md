# Documentation Index — Agentic Development Framework (ADLC & Multi-Agent)

<!-- SDD-VIBE-3D-DIAGRAM -->
![SDD-Vibe 1-in-2 Single Workflow 3D Stack](diagrams/3d-sdd-vibe-pipeline.svg)

**MUST** start here before planning or development. Baseline: `1.0.0` (2026-11-04).

## Authority

1. `docs/constitution.md`, `docs/rules.md`: controlled process baseline.
2. `docs/product.md`, `docs/plan.md`, `docs/prompts.md`, feature specifications and `docs/prd.md`: discovery & behavior (index: `docs/spec.md`; contracts: `docs/features/`).
3. Architecture/data/API contracts and accepted ADRs: implementation boundaries.
4. `docs/task.md`: authorized work; `docs/memory.md`: context only.

**MUST** keep all agent specifications in `docs/agents/` (rules: [`agents/README.md`](agents/README.md)); a repository-level `specs/` directory is not permitted.

## File registry

- [`constitution.md`](constitution.md) — Immutable engineering principles and authority hierarchy.
- [`rules.md`](rules.md) — Enforceable engineering and AI-agent process baseline.
- [`product.md`](product.md) — Product vision, users, value, capabilities and boundaries; parent of PRD and specs.
- [`plan.md`](plan.md) — Short-cycle discovery, frontend sensory prototype, and milestone plan.
- [`prompts.md`](prompts.md) — Versioned AI master and task prompts for rapid iteration.
- [`prd.md`](prd.md) — Product requirements and measurable user outcomes.
- [`spec.md`](spec.md) — SDD-Vibe index of current feature contracts.
- [`change-control.md`](change-control.md) — No-exception governed change workflow for SDD.
- [`requirements-traceability.md`](requirements-traceability.md) — Requirement-to-task-to-test-to-evidence traceability.
- [`acceptance-criteria.md`](acceptance-criteria.md) — Standards for objective verification.
- [`system-architecture.md`](system-architecture.md) — High- and low-level designs, boundaries and decisions.
- [`tech-stacks.md`](tech-stacks.md) — Approved technology inventory and decision rationale.
- [`design.md`](design.md) — UI, interaction and visual design contract.
- [`database.md`](database.md) — Persistence architecture, schema, migration and retention contract.
- [`apis.md`](apis.md) — Machine-checkable API and integration behavior contract.
- [`security.md`](security.md) — Security, privacy and legal applicability controls.
- [`ai-security.md`](ai-security.md) — Universal AI Security & OWASP LLM/Agentic threat-defense standard across all domain tracks.
- [`code-testing.md`](code-testing.md) — Project test pyramid and TDD release gate.
- [`code-review.md`](code-review.md) — PR and design review acceptance standard.
- [`error-tracker.md`](error-tracker.md) — Recurring defect prevention and failure history.
- [`agents.md`](agents.md) — Multi-agent execution and delegation governance.
- [`model-compatibility.md`](model-compatibility.md) — Universal closed-weight & open-weight NLP/LLM/VLM/VVLM compatibility matrix, parameter & quantization floors, and minimum model versions.
- [`adlc.md`](adlc.md) — Agent Development Lifecycle (ADLC) standard for probabilistic/agentic AI systems (`SDLC | ADLC | HYBRID`).
- [`llm-fine-tuning.md`](llm-fine-tuning.md) — Dedicated specification for LLM model making, fine-tuning (`SFT`/`LoRA`/`QLoRA`/`DPO`/`RLHF`), tokenization, and eval gates.
- [`feature-engineering.md`](feature-engineering.md) — Dedicated specification for feature engineering catalogs, source-to-model feature mapping, and leakage/drift guards.
- [`forward-deployed-engineering.md`](forward-deployed-engineering.md) — Optional Forward Deployed Engineering (FDE) Field-to-Core overlay for customer-embedded builds.
- [`memory.md`](memory.md) — Verified project-state recap, never source of new requirements.
- [`skills.md`](skills.md) — Registry of portable reusable agent skills.
- [`hooks.md`](hooks.md) — Event-driven agent and Git automation controls.
- [`plugins.md`](plugins.md) — Governance for code-agent plugins and extensions.
- [`connectors.md`](connectors.md) — MCP server and external-tool connector security/operations.
- [`accessibility.md`](accessibility.md) — Accessibility targets and validation.
- [`performance.md`](performance.md) — Performance constraints and regression methods.
- [`observability.md`](observability.md) — Production metrics, logs, tracing and alerting.
- [`devops.md`](devops.md) — Git/PR/CI/CD engineering controls.
- [`deployment.md`](deployment.md) — Release execution and recovery contract.
- [`environments.md`](environments.md) — Reproducible environment and configuration register.
- [`dependencies.md`](dependencies.md) — Third-party software and vendor governance.
- [`risk-register.md`](risk-register.md) — Delivery and technical risk tracking.
- [`decision-log.md`](decision-log.md) — Business, product and delivery decisions.
- [`task.md`](task.md) — Scoped, traceable units of work.
- [`dashboard-inbox.md`](dashboard-inbox.md) — Live queue of Project Dashboard requests & tasks for AI agents.
- [`phases.md`](phases.md) — Release milestones and phase-level acceptance.
- [`release-checklist.md`](release-checklist.md) — Evidence-based final ship/no-ship approval.
- [`runbook.md`](runbook.md) — Incident response and operating procedures.
- [`handoff.md`](handoff.md) — Verifiable project transfer to another engineer or team.
- [`granular-feature-workflow.md`](granular-feature-workflow.md) — Granular Agent & Developer feature development loop (`FEAT-###`).
- [`CHANGELOG.md`](CHANGELOG.md) — Product/feature changelog (Keep a Changelog).
- [`guideline-CHANGELOG.md`](guideline-CHANGELOG.md) — Process/guideline baseline revisions.

## Additional directories

- `docs/agents/`: versioned agent contracts (`AGENT-###`), `AGENT-TEMPLATE.md`, lifecycle and eval ID rules (`agents/README.md`).
- `docs/adrs/`: architecture decisions (`ADR-TEMPLATE.md`, `ADR-####-title.md`).
- `docs/changes/`, `docs/approvals/`: change requests (`CR-###`) and approval records (`APR-###`); dashboard drafts `approval-phase-*.md` are gitignored until a human completes them.
- `docs/domains/`: optional controlled domain extensions.
- `playbooks/`: 11 operational workflow instructions.
- `.agents/`: portable skills (`21` playbooks including `workflow-deployment-guider`, `adlc-evals`, `fde-engagement`, and `agentic-team-ecosystem`), `17` collision-free `-ca-agent` commands (including `/activate-ca-agent`), lifecycle hooks and reporting templates (`AGENT-SPEC-TEMPLATE.md`, `FDE-ENGAGEMENT-TEMPLATE.md`, `DEVELOPER-INTENT-BRIEF.md`).
- `scripts/`: `check_docs.py` (documentation/spec conformance) and `manifest.py` (MANIFEST generation and verification), run in CI and pre-commit.

## Read matrix

- **MUST** read `AGENTS.md`, `docs/constitution.md`, `docs/rules.md`, current approved spec, task and applicable security/testing docs before code edits.
- **MUST** read release-checklist and devops/deployment docs before release.
- **MUST** reconcile `docs/memory.md` against source documents.

## Agent Configuration & Sovereign Tooling

### Mandatory Rules

- **MUST** rely on canonical `.agents/` contracts (`.agents/commands/`, `.agents/skills/`) as the cross-IDE source of truth.
- **MUST** verify compatibility before activating skills, hooks, plugins, MCP servers, or custom commands.
- **MUST** maintain consistency with the project's approved guidelines and specifications.