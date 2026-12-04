# DevOps

> **Document class:** Controlled process guideline  
> **Framework:** Agentic-Development  
> **Guideline baseline:** 1.0.0  
> **Status:** Template; project-specific content requires review

<!-- SDD-VIBE-3D-DIAGRAM -->
![CI/CD & Quality Gate Pipeline](diagrams/flow-cicd-devops.svg)

## Purpose

Git/PR/CI/CD engineering controls.

## Agent read trigger

**MUST** read or consult this file: During repository setup, PR, build and deployment.

## Normative sections and rules

### 1. Git

- **MUST** — Use protected branches, least-privilege access and identifiable task branches.

### 2. Commits

- **MUST** — Use agreed conventions with meaningful scope; avoid secret and generated-noise commits.

### 3. PR

- **MUST** — Link task, spec, change request, tests, reviewers and compatibility impacts.

### 4. CI

- **MUST** — Run formatting, lint/static analysis, tests, secret checks, relevant security scans and reproducible build.

### 5. Artifact

- **MUST** — Promote immutable tested artifacts, record provenance and use environment approval gates.

### 6. Secrets

- **MUST** — Use trusted CI secret store; limit permissions for pull-request workflows.

### 7. Deploy

- **MUST** — Document staging promotion, verification, monitoring and rollback/roll-forward path.

### 8. Templates

- **SHOULD** — Use platform-equivalent issue, codeowner, PR and CI configuration files.

### 9. No bypass

- **MUST** — Never use `--no-verify`, force-push to protected branches or disable required CI checks without a recorded approval.

### 10. GitHub `README.md`, Release Versions & `.md`/`.txt` Standards

- **MUST** — Keep `README.md` detailed, well-designed, cleanly formatted, and professionally presented (covering project purpose, architecture/workflow overview, quick-start setup, feature/command reference, and license).
- **SHOULD** — Include **diagrams (Mermaid/SVG), screenshots/images, and optional demo videos/GIFs** where helpful for architectural or UI clarity, ensuring all relative asset paths resolve.
- **MUST** — Maintain accurate **Release Versions** (`vX.Y.Z`) and release descriptions consistently across `README.md`, `CHANGELOG.md`, `docs/CHANGELOG.md`, and `package.json` / manifest metadata on every release.
- **MUST** — Format all required `.md` and `.txt` files according to project criteria (UTF-8, clean headings/tables/code fences, resolved relative links, governed `docs/*.md` headers/closing sections, valid `.agents/` YAML frontmatter, and `0` errors in `scripts/check_docs.py` and `scripts/manifest.py --check`).

## Evidence and change control

- **MUST** record owner, revision/date, relevant approval reference, and traceable evidence in the applicable project instantiation.
- **MUST** route changes to process rules through `docs/guideline-CHANGELOG.md` and formal baseline revision; route feature behavior through approved versioned specs and `docs/CHANGELOG.md`.
- **SHOULD** keep links to canonical artifacts instead of duplicating definitions.

## Agentic-Development enforcement

- **MUST** fail CI when `scripts/check_docs.py` or `scripts/manifest.py --check` fails, or when tests for cited ACs are missing.
- **MUST** require PR templates to cite feature ID/version, task ID and CR (if any).