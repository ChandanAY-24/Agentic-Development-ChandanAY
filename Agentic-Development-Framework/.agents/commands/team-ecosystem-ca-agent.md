---
description: "Orchestrate the 14-team Agentic AI Development Ecosystem step by step for SaaS, E-commerce, Brand, Software, App, Agents, LLM Fine-Tuning/Feature Engineering, AI/ML, GenAI, AI Automations, Computer Vision, and OS projects."
argument-hint: "[project-type or step number, e.g. saas | ecommerce | agents | llm | aiml | genai | automation | cv | os | step-1]"
---

# /team-ecosystem-ca-agent

<!-- SDD-VIBE-3D-DIAGRAM -->
![14-Team Agentic Ecosystem 3D Topology](../../docs/diagrams/3d-agentic-ecosystem.svg)

**Purpose:** Activate the optional, default-installed `agentic-team-ecosystem` skill to run a step-by-step, multi-team Agentic AI workflow across Groups 1–4 and Teams 1–14.

## When to run

**MUST** invoke when the Developer wants full multi-team orchestration (or a specific step/domain track) using the `agentic-team-ecosystem` playbook.

## Inputs

- **MUST** read `AGENTS.md`, `.agents/skills/agentic-team-ecosystem/SKILL.md`, and the relevant `references/*.md` file for the active step only.
- **MUST** classify the project domain (`SaaS`, `E-commerce`, `Brand`, `Software`, `App`, `Agents`, `LLM/Fine-Tuning`, `AI/ML`, `GenAI`, `AI Automations`, `Computer Vision`, `OS`) before activating Group Main Agents.

## Procedure

1. **MUST** execute **Step 0 (Intake & Domain Classification)** with **only Main Agent + Team 14 (Manual Workflow Guider)** active—never trigger Teams 1–13 at once.
2. **MUST** proceed strictly **step-by-step (Steps 0–9)** using **Just-In-Time (JIT) Opt-In Activation**: before activating any team, either wait for the Developer's explicit request or emit a **Team Activation Notice** (`01-hierarchy-and-auto-triggers.md`) and wait for Developer confirmation.
3. **MUST** notify and ask to trigger **Team 1** Kanban & Google Sheet CSV export (`Project-Manager-Dashboard` `/api/kanban-export`) immediately after **Step 3 (Frontend / Interface Sensory Demo)** is approved.
4. **MUST** obey SDD-Vibe spec-lock, Red-Green-Refactor TDD, `logs/*.log` hygiene, and security-first vetting before installing any external skill/MCP/plugin.
5. **SHOULD** ensure every active Team (`Teams 1–14`) closes its output or suggestion with **either** the **Best Next Move (Recommended)**, **Developer's Choice** options, **or both** together.

## Ecosystem Team Mapping (Optional JIT)
- **Step & Team:** `Steps 0–9` → **Main Agent + Team 14** (`/team-14-ca-agent`) | **Direct Team Commands:** `/team-1-ca-agent` .. `/team-14-ca-agent`
- **Best Git Reference (Rank #1):** [`anthropics/skills`](https://github.com/anthropics/skills) (`Tier 1`)

## Stop conditions

**MUST** stop and ask the Developer on domain ambiguity, missing gate approval, security/secret leak findings, or unauthorized edits to `APPROVED` specs.