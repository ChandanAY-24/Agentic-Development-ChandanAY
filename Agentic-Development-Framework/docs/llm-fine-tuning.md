# LLM Model Making & Fine-Tuning Specification (`docs/llm-fine-tuning.md`)

> **Document class:** Controlled engineering blueprint  
> **Framework:** Agentic-Development  
> **Guideline baseline:** 1.0.0  
> **Status:** Active Standard

<!-- SDD-VIBE-3D-DIAGRAM -->
![SDD-Vibe 1-in-2 Single Workflow 3D Stack](diagrams/3d-sdd-vibe-pipeline.svg)

## Purpose

Define the canonical specification, hyperparameter, tokenization, dataset, and evaluation gate fields for **LLMs Model Making & Fine-Tuning** (`llm`), **AI / ML Development** (`aiml`), and **Generative AI** (`genai`) tracks.

## Agent read trigger

**MUST** read or consult this file when creating, pre-training, fine-tuning (`SFT`/`LoRA`/`QLoRA`/`DPO`/`RLHF`), or quantizing LLMs. Skip for deterministic `SDLC` CRUD/UI projects.

---

## 1. Model Making & Base Selection

| Field | Value / Specification | Notes |
| :--- | :--- | :--- |
| **Target Model ID** | `<org/model-name-vX>` | Semantic versioned artifact |
| **Base Model / Checkpoint** | `<e.g. Qwen/Qwen2.5-32B-Instruct>` | License & commercial terms verified |
| **Training Objective** | `SFT` / `LoRA` / `QLoRA` / `DPO` / `ORPO` / `RLHF` / `Continual Pre-Training` | Select primary method |
| **Parameter Floor & Context** | `<e.g. 32B, 32K–128K context>` | Align with `docs/model-compatibility.md` |
| **Target Quantization** | `BF16` / `FP8` / `Q4_K_M` / `AWQ` | Serving & VRAM target |
| **Model Registry / Output URI** | `<hf://... | s3://... | local://models/...>` | Immutable checkpoint hash |

---

## 2. Fine-Tuning Hyperparameters & Compute Contract

| Parameter | Value | Guardrail / Rationale |
| :--- | :--- | :--- |
| **LoRA Rank (`r`) / Alpha (`lora_alpha`)** | `<e.g. r=16, alpha=32>` | `N/A` if full fine-tuning |
| **LoRA Target Modules** | `<e.g. q_proj, k_proj, v_proj, o_proj, gate_proj, up_proj, down_proj>` | Attention + MLP layers |
| **LoRA Dropout** | `<e.g. 0.05>` | Overfitting prevention |
| **Learning Rate & Scheduler** | `<e.g. 2e-4, cosine, warmup_ratio=0.03>` | Gradient clipping `max_grad_norm=1.0` |
| **Batch Size & Grad Accumulation** | `<e.g. per_device=4, grad_accum=8>` | Effective batch size documented |
| **Epochs / Max Steps** | `<e.g. 3 epochs>` | Early stopping on validation loss |
| **Precision & Seed** | `<e.g. bf16=true, seed=42>` | Reproducibility guarantee |
| **Hardware / Budget Cap** | `<e.g. 1x A100 80GB, max $XX / X hrs>` | Escalate to Team 12 if exceeded |

---

## 3. Dataset, Tokenization & Safety Contract

| Field | Specification | Verification Gate |
| :--- | :--- | :--- |
| **Train / Val / Test Split** | `<e.g. 80% / 10% / 10%>` (SHA-256 manifest) | Zero train-test leakage (`check_docs` / script) |
| **Prompt / Chat Template** | `<ChatML | Llama-3 | Custom JSON schema>` | Verified against tokenizer `eos_token` |
| **Max Sequence Length** | `<e.g. 4096 | 8192>` | Truncation rate `< 1%` logged |
| **PII Scrubbing & Deduplication** | `<MinHash / regex PII redaction>` | Zero raw PII/secrets in dataset |
| **Synthetic / Preference Pairs** | `<Chosen vs. Rejected provenance>` | Required for `DPO` / `ORPO` / `RLHF` |

---

## 4. Evaluation Benchmarks & Promotion Gates

| Metric / Benchmark | Baseline Score | Target Gate | Observed Score | Status |
| :--- | :---: | :---: | :---: | :---: |
| **Validation Loss / Perplexity** | `—` | `< target` | `—` | `PENDING` |
| **Domain Task Accuracy / F1** | `—` | `>= target%` | `—` | `PENDING` |
| **Structured Output / JSON Validity** | `—` | `>= 99%` | `—` | `PENDING` |
| **Safety / Refusal / Jailbreak Suite** | `—` | `0 Critical` | `—` | `PENDING` |
| **Serving Latency (TTFT / tok/s) & VRAM** | `—` | `<= SLA` | `—` | `PENDING` |

- **Audit Trail:** Pipe all training, eval, and benchmark runs to `logs/test.log` and `logs/dev.log`.

## Evidence and change control

- **MUST** record dataset split SHA-256 hashes, hyperparameter diffs, and benchmark results in `logs/test.log` before promoting any checkpoint to the model registry.
- **MUST** lock model promotion criteria via `/spec-check-ca-agent` and `docs/change-control.md` before changing production base models or quantization targets.

## Agentic-Development enforcement

- **MUST** reject checkpoints without reproducible seeds, PII-scrubbed datasets, and passing safety/eval gates.