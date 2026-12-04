# Model Compatibility & Minimum Version Matrix (Any Brain)

> **Document class:** Controlled process guideline  
> **Framework:** Agentic-Development  
> **Guideline baseline:** 1.0.0  
> **Status:** Active reference; update when new model floors are validated

<!-- SDD-VIBE-3D-DIAGRAM -->
![Cross-IDE Portability Engine 3D Sync Hub](diagrams/3d-cross-ide-portability.svg)

## Purpose

Defines universal **closed-weight and open-weight AI brain compatibility** across **NLP**, **LLM**, **VLM**, and **VVLM** frontier models (Gemini, Claude, OpenAI, DeepSeek, Qwen, Kimi, Mistral, Llama, Gemma, GLM, and peers), including **minimum model versions**, **parameter & quantization floors**, and **tier routing** for `SDD-Vibe`.

## Agent read trigger

**MUST** read or consult this file: At Step 0 (Intake & Model Selection), when switching AI models/runners, or when Team 14 routes NLP/VLM/VVLM capabilities.

---

## 1. Philosophy: IDE-Agnostic & Brain-Agnostic

`SDD-Vibe` is designed so **any capable closed-weight or open-weight AI brain** can adopt the 1-in-2 Single Workflow (`AGENTS.md` + `.agents/` + `docs/` + `logs/`) without vendor lock-in. Whether you run cloud frontier APIs or self-hosted open-weight models via **Ollama, vLLM, SGLang, LM Studio, OpenCode, Cline, Roo Code, or OpenRouter**, the workflow contracts remain identical.

---

## 2. Universal Capability Floor (Minimum Requirements for Any Brain)

Before running `SDD-Vibe` autonomously, verify that the chosen model meets **all five capability floors** below:

1. **Parameter Count Floor (Model Size — Dense & MoE):**
   - **NLP / Embeddings / Rerankers:** `>= 0.5B–3B` for retrieval/embeddings; `>= 7B–14B` dense for natural-language intent routing and spec summaries.
   - **Lean / UI Prototyping / Single-File Edits:** `>= 14B` dense (or `>= 16B–30B` MoE with `>= 3B` active parameters).
   - **Standard / Multi-File Coding & SDD-TDD:** `>= 32B` dense (or `>= 30B+` MoE with `>= 14B+` active parameters) to prevent spec, YAML, and `AC-FEAT###-##` traceability drift.
   - **Full / Architecture, Security Audits & Multi-Agent Orchestration:** `>= 70B` dense, frontier MoE (`>= 200B+` total / `>= 20B+` active), or frontier closed-weight models.
   - **Below Floor (`< 7B–14B`):** Use only for local autocomplete, embeddings, or isolated snippets—never autonomous SDD-TDD or multi-file refactors.
2. **Context Window Floor:** `>= 32K` tokens minimum (`128K+` recommended) to hold `AGENTS.md`, the active `docs/features/FEAT-###.md` contract, `docs/task.md`, and code diffs simultaneously.
3. **Structured Tool-Calling & File Editing:** Reliable JSON/function-calling and clean diff/patch generation without corrupting YAML frontmatter or Markdown tables.
4. **Quantization Floor (Local / Self-Hosted Open-Weight):** `>= Q4_K_M` (4-bit) or `FP8` minimum. Avoid `Q2`/`Q3` quantizations for SDD-TDD contract compliance.
5. **Modality & Brain-Type Routing (NLP vs. LLM vs. VLM vs. VVLM):**
   - **NLP (Natural Language Processing / Embeddings / Rerankers / Instruction-Tuned Text):** Handles natural-language prompt & chat trigger parsing (`activate ca agents`, `/dashboard`, `project dashboard`), domain/requirement extraction, spec summarization, and semantic retrieval (`BGE-M3`, `Qwen3-Embedding`, `text-embedding-3-small`, `gemini-embedding-001`).
   - **LLM (Text-Only Reasoning & Coding):** Full support for SDD, Red-Green-Refactor TDD, backend APIs, and Playwright/DOM accessibility-tree UI verification.
   - **VLM (Vision-Language Models):** Enables screenshot, SVG diagram, and visual layout inspection during Stage A Frontend Sensory Demo (`/run-ca-agent`).
   - **VVLM (Video/Voice/Realtime Multimodal):** Optional for live screen-recording review, voice-driven Vibe-Coding, and real-time UI walkthroughs.

---

## 3. Closed-Weight Frontier Models (Minimum Versions)

| Family / Provider | Modality | Minimum (Lean / Quick) | Minimum (Standard / Coding) | Minimum (Full / Arch & TDD) | Recommended Frontier |
|---|---|---|---|---|---|
| **Google Gemini** | NLP / LLM / VLM / VVLM | `Gemini 2.5 Flash-Lite` / `2.5 Flash` | `Gemini 2.5 Flash` | `Gemini 2.5 Pro` | `Gemini 3.0 Flash` / `3.1 Pro`+ |
| **Anthropic Claude** | NLP / LLM / VLM | `Claude 3.5 Haiku` | `Claude 3.7 Sonnet` | `Claude 3.7 Sonnet` / `Sonnet 4` | `Claude Sonnet 4.5` / `Opus 4`+ |
| **OpenAI** | NLP / LLM / VLM / VVLM | `GPT-4o-mini` / `GPT-4.1-mini` | `GPT-4o` (2024-08+) / `GPT-4.1` | `o3-mini` / `GPT-4.1` | `o3` / `GPT-5`+ |
| **xAI Grok** | NLP / LLM / VLM | `Grok 3 Mini` | `Grok 3` | `Grok 3` | `Grok 4`+ |

---

## 4. Open-Weight Frontier Models (Minimum Versions)

| Family / Provider | Modality | Minimum (Lean / UI) | Minimum (Standard / Coding) | Minimum (Full / Arch & TDD) | VLM / VVLM Companion |
|---|---|---|---|---|---|
| **DeepSeek** | NLP / LLM / VLM | `DeepSeek-V3` | `DeepSeek-V3` | `DeepSeek-R1` | `DeepSeek-VL2` (VLM) |
| **Alibaba Qwen** | NLP / LLM / VLM / VVLM | `Qwen2.5-Coder-14B` / `Qwen3-14B` | `Qwen2.5-Coder-32B` / `Qwen3-32B` | `Qwen2.5-72B` / `QwQ-32B` / `Qwen3-235B-A22B` | `Qwen2.5-VL-7B+` / `Qwen2.5-Omni` (VVLM) |
| **Moonshot Kimi** | NLP / LLM / VLM | `Kimi k1.5` | `Kimi k1.5` / `Kimi-Dev` | `Kimi K2` | `Kimi-VL` (VLM) |
| **Mistral AI** | NLP / LLM / VLM | `Mistral Small 3 (24B)` | `Codestral 25.01` / `Devstral` | `Mistral Large 2 (2411)` | `Pixtral 12B` / `Pixtral Large` (VLM) |
| **Meta Llama** | NLP / LLM / VLM | `Llama 3.1 8B` *(Lean only)* / `Llama 4 Scout` | `Llama 3.3 70B` / `Llama 4 Scout` | `Llama 3.3 70B` / `Llama 4 Maverick` | `Llama 3.2 11B/90B Vision` / `Llama 4` |
| **Google Gemma** | NLP / LLM / VLM | `Gemma 3 12B` | `Gemma 3 27B` | `Gemma 3 27B` *(with human spec review)* | `Gemma 3 12B/27B` (native VLM) |
| **Zhipu GLM** | NLP / LLM / VLM | `GLM-4-9B` *(Lean only)* | `GLM-4.5-Air` | `GLM-4.5` | `GLM-4V` (VLM) |

---

## 5. Adopting SDD-Vibe on Open-Weight & Local Runners

1. **Bootstrap the Workspace:** Run `python scripts/init_project.py --ides all` (or `./activate-ca-agents`) so `AGENTS.md`, `.agents/commands/*-ca-agent.md`, and `.agents/skills/` are discoverable.
2. **Load `AGENTS.md` as System Context:** Point your runner (Ollama + OpenCode/Cline/Roo Code, vLLM, LM Studio, or OpenRouter) to `AGENTS.md` and `docs/INDEX.md`.
3. **Choose the Right Tier per Step:**
   - **Step 0–1 (NLP Intent & Discovery):** Lean / NLP model (`>= 14B` or Flash/Haiku/Mini).
   - **Step 3 (Frontend Sensory Demo):** Standard LLM + VLM (`>= 32B` or Vision-capable model).
   - **Step 5–6 (Spec Lock, TDD & Security Audit):** Full / Reasoning model (`>= 70B` dense, frontier MoE, or Pro/Sonnet/o3/R1).
4. **Auto-Adjust Effort & Log Optimized Telemetry:** When the Developer has not explicitly set a reasoning effort or tier, automatically select `low/lean` (intake, `dashboard`, `gitlogs`, `activate`), `medium/standard` (feature coding, UI), or `high/full` (`/plan-ca-agent`, `/tdd-ca-agent`, `/security-audit-ca-agent`, `/verify-ca-agent`, `/errorlogs-ca-agent`). Record provenance per `docs/agents.md` (§10) and log token usage via `python scripts/log_telemetry.py --command <cmd> --input <n> --output <n> --cached <n>` (which auto-adjusts `--effort`/`--tier` and skips empty zero-token events).

## Evidence and change control

- **MUST** record owner, revision/date, and traceable evidence when updating minimum model versions or parameter/quantization floors.
- **MUST** route changes to process rules through `docs/guideline-CHANGELOG.md` and formal baseline revision.
- **SHOULD** keep links to canonical artifacts instead of duplicating definitions.

## Agentic-Development enforcement

- **MUST** verify at Step 0 (via Team 14 or the Main Agent) that the active brain meets the parameter, context (`>= 32K`), tool-calling, and quantization (`>= Q4_K_M` / `FP8`) floors before executing autonomous Stage B TDD or architecture changes.
- **MUST** route Stage A visual checks to Playwright/DOM accessibility trees and structured diffs when running a text-only LLM/NLP model without VLM/VVLM support.
