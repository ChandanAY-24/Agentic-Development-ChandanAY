# Universal AI Security & Threat-Defense Standard (`docs/ai-security.md`)

> **Document class:** Controlled engineering blueprint  
> **Framework:** Agentic-Development  
> **Guideline baseline:** 1.0.0  
> **Status:** Active Standard

<!-- SDD-VIBE-3D-DIAGRAM -->
![Defense-in-Depth Security 3D Stack](diagrams/3d-security-defense.svg)

## Purpose

Establish a unified, zero-dependency **AI Security & Threat-Defense Standard** (aligned with **OWASP Top 10 for LLM & Agentic Applications**) across all Universal Domain Tracks in `SDD-Vibe-Framework`—covering deterministic (`SDLC`), probabilistic/agentic (`ADLC`), and hybrid (`HYBRID`) systems.

## Agent read trigger

**MUST** read or consult this file before implementing, fine-tuning, deploying, or auditing any project on the `agents`, `llm`, `aiml`, `genai`, `automation`, `ml`, or `cv` domain tracks, or when running `/security-audit-ca-agent`.

---

## 1. Universal Domain Security Matrix

| Domain Track | Primary Threat Vectors | Mandatory Controls & Verification Gates |
| :--- | :--- | :--- |
| **Agents Creations (`agents`)** | Indirect prompt injection, tool-call privilege escalation, MCP/tool poisoning, SSRF via tool URLs, infinite loop / token-drain DoS, memory poisoning | Isolate untrusted content from system instructions; least-privilege MCP/tool scopes; URL allowlists for fetch tools; max-step & token-budget caps; HITL approval for destructive/external actions |
| **LLMs Model Making & Fine-Tuning (`llm`)** | Training data poisoning / backdoors, PII/secret memorization, unsafe `pickle` deserialization, unpinned base weights, alignment/refusal regression | Prefer `safetensors` (`weights_only=True` if PyTorch); SHA-256 pin base weights & dataset splits; scrub PII/secrets pre-training; pass safety/jailbreak gates in `docs/llm-fine-tuning.md` |
| **AI / ML & Feature Engineering (`aiml`, `ml`)** | Point-in-time data leakage, feature-store poisoning, unauthenticated inference endpoints, adversarial evasion, silent drift | Enforce `event_timestamp <= label_timestamp`; authenticate feature-store/model APIs; bound input schemas; monitor PSI/KS drift in `docs/feature-engineering.md` |
| **Generative AI & RAG (`genai`)** | Vector DB corpus poisoning, cross-tenant retrieval leakage, XSS/HTML injection from LLM output, hallucinated citations | Enforce tenant/ACL metadata filters on every vector query; validate structured JSON schemas; sanitize rendered markdown/HTML; run LLM-as-judge safety evals |
| **AI Automations (`automation`)** | Webhook spoofing, replay attacks, runaway recursion/loops, connector token over-privilege, unredacted PII in DLQs | Verify HMAC signatures + timestamps; enforce idempotency keys; bound retry/recursion depth; redact PII/secrets in dead-letter queues & `logs/*.log` |
| **Computer Vision (`cv`)** | Biometric/face/license-plate PII exposure, tampered edge weights, unauthenticated RTSP/camera streams, adversarial patches | Anonymize/blur PII & enforce retention limits; sign ONNX/TensorRT artifacts; require TLS + auth on video streams |
| **SaaS / E-commerce / App / OS** | OWASP Top 10, broken object-level auth (BOLA/IDOR), CSRF/XSS, deceptive file uploads, memory-safety/privilege bugs | Enforce server-side RBAC/RLS (`docs/security.md`), 2FA/MFA, magic-byte upload checks, payment webhook HMAC, and memory/privilege audits |

---

## 2. Automated Static & Runtime Guardrails

1. **Zero-Dependency AI Security Scanner (`scripts/ai_security_check.py`):**
   - Run `python scripts/ai_security_check.py` during `/security-audit-ca-agent` and CI.
   - Blocks hardcoded API/model tokens (`sk-`, `hf_`, `AIza`, `ghp_`, `AKIA`), unsafe deserialization (`pickle.load`, `torch.load` without `weights_only=True`, unsafe `yaml.load`), `shell=True`, `verify=False`, and `NODE_TLS_REJECT_UNAUTHORIZED=0`.
2. **Pre-Tool Execution Guard (`scripts/hooks/pre_tool_guard.py`):**
   - Blocks `--no-verify`, destructive `rm -rf` targets, piped remote script execution (`curl ... | bash`), TLS verification bypasses, and force-pushes to `main`/`master`.
3. **Log & Context Hygiene (`logs/*.log`):**
   - Never persist raw API keys, session cookies, or unredacted user PII into prompts, `docs/memory.md`, or `logs/*.log`.

---

## Evidence and change control

- **MUST** record `python scripts/ai_security_check.py` output and domain-specific threat mitigations (`NFR-FEAT###-##` / `AGENT-###`) in `logs/test.log` before `/release-check-ca-agent`.
- **MUST** route any security policy exception or control change through `docs/change-control.md` and `/change-request-ca-agent`.

## Agentic-Development enforcement

- **MUST** block release on any unresolved Critical/High finding from `ai_security_check.py`, `security-auditor`, or domain eval/safety gates.
