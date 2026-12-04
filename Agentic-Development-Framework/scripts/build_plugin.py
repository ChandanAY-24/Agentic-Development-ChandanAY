#!/usr/bin/env python3
"""Package SDD-Vibe-Framework into the unified Chandan-Adhikary-Guidance plugin & master skill.

Usage:
    python SDD-Vibe-Framework/scripts/build_plugin.py --out D:/CONTRIBUTION/Chandan-Adhikary-Guidance
    python SDD-Vibe-Framework/scripts/build_plugin.py --out D:/CONTRIBUTION/Chandan-Adhikary-Guidance --validate
    python SDD-Vibe-Framework/scripts/build_plugin.py --out D:/CONTRIBUTION/Chandan-Adhikary-Guidance --install-global
    python SDD-Vibe-Framework/scripts/build_plugin.py --skill-only ~/.claude/skills/chandan-adhikary-guidance
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import sys
from pathlib import Path

FRAMEWORK_ROOT = Path(__file__).resolve().parent.parent
REPO_ROOT = FRAMEWORK_ROOT.parent
PLUGIN_ID = "chandan-adhikary-guidance"
PLUGIN_DISPLAY_NAME = "Chandan-Adhikary-Guidance"
ALLOWED_PLUGIN_JSON_KEYS = {
    "name",
    "displayName",
    "version",
    "description",
    "logo",
    "suggestedPrompts",
    "author",
    "homepage",
    "repository",
    "disabled",
}


def write_lf(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text.replace("\r\n", "\n"), encoding="utf-8", newline="\n")


def load_version() -> str:
    manifest_path = FRAMEWORK_ROOT / "MANIFEST.json"
    if manifest_path.exists():
        data = json.loads(manifest_path.read_text(encoding="utf-8"))
        return str(data.get("baseline", "1.0.0"))
    return "1.0.0"


def build_plugin_json(version: str) -> str:
    manifest = {
        "name": PLUGIN_ID,
        "displayName": PLUGIN_DISPLAY_NAME,
        "version": version,
        "description": (
            "Unified SDD-Vibe 1-in-2 engineering workflow, 14-team agentic ecosystem, "
            "32 collision-free *-ca-agent commands, and brain-agnostic model/effort routing."
        ),
        "author": "Chandan Adhikary",
        "suggestedPrompts": [
            "Activate Chandan-Adhikary-Guidance in this workspace and inspect project readiness",
            "Plan a new feature with /plan-ca-agent using Domain Knowledge + HLD/LLD first",
            "Start Stage A frontend sensory demo and verify UI before locking backend specs",
        ],
    }
    return json.dumps(manifest, indent=2) + "\n"


def build_rules_agents_md() -> str:
    return """# Chandan-Adhikary-Guidance — Workspace-Scoped Governance

> **Zero-Conflict Scoping:** These rules apply **only** when the active workspace has `docs/spec.md` or `.sdd-vibe` initialized, or when the developer explicitly invokes `Chandan-Adhikary-Guidance` / `*-ca-agent` commands. In unrelated repositories, stay dormant and follow that repository's own conventions.

## Core Directives (When Active)
1. **1-in-2 Single Workflow:** Allow rapid UI/UX discovery in `PROTOTYPE` / `DRAFT` (Stage A Frontend-First sensory demo), then lock `APPROVED` feature contracts in `docs/features/` before Red-Green-Refactor TDD backend, persistence, and auth implementation.
2. **Never Code Speculatively:** Read the prompt, analyze impact, check `docs/plan.md` / `docs/spec.md`, and clarify `CRITICAL` ambiguities before writing implementation code.
3. **Collision-Free Commands:** All workflow commands use the `*-ca-agent` namespace (`/activate-ca-agent`, `/plan-ca-agent`, `/run-ca-agent`, `/tdd-ca-agent`, `/team-ecosystem-ca-agent`, etc.) so they never shadow built-in IDE commands.
4. **Dedicated Logging:** Write runtime, test, and error logs inside `logs/*.log` (with PII/secrets redacted), never in the repository root.
5. **Brain-Agnostic & Auto-Effort:** Support any closed-weight or open-weight NLP/LLM/VLM/VVLM model meeting capability floors (`>= 14B` Lean, `>= 32B` Standard, `>= 70B` Full, `>= 32K` context). Auto-adjust effort (`low` for intake/dashboard/gitlogs, `medium` for UI/feature coding, `high` for planning/TDD/security/verification).
6. **Transparency Contract:** Tag verified claims `[VERIFIED: <source>]` vs `[ASSUMPTION — NEEDS CONFIRMATION]`. Never silently load external third-party skills without developer confirmation.
7. **Proactive Next-Move & Developer Choice (Chat & All Teams):** Whenever giving suggestions or finishing a step in chat (including across `Teams 1–14`), proactively provide **either** the **Best Next Move (Recommended)** for the project (concrete command or action + why), **Developer's Choice** alternatives, **or both** together so the developer can accept or choose their own path.
"""


def build_hooks_json() -> str:
    # Safe global hooks: run project scripts/hooks/*.py only if both .sdd-vibe/docs/spec.md and the hook script exist.
    def guarded_cmd(script_rel: str) -> str:
        return (
            "python -c \"import pathlib,subprocess,sys; "
            f"p=pathlib.Path('{script_rel}'); "
            "active=(pathlib.Path('.sdd-vibe').exists() or pathlib.Path('docs/spec.md').exists()); "
            "sys.exit(subprocess.call([sys.executable,str(p)]) if (active and p.exists()) else 0)\""
        )

    hooks = {
        "session-baseline": {
            "SessionStart": [
                {"type": "command", "command": guarded_cmd("scripts/hooks/session_start.py"), "timeout": 10}
            ]
        },
        "command-safety-guard": {
            "PreToolUse": [
                {
                    "matcher": "run_command",
                    "hooks": [
                        {"type": "command", "command": guarded_cmd("scripts/hooks/pre_tool_guard.py"), "timeout": 10}
                    ],
                }
            ]
        },
        "docs-sync-check": {
            "PostToolUse": [
                {
                    "matcher": "write_file|edit_file",
                    "hooks": [
                        {"type": "command", "command": guarded_cmd("scripts/hooks/post_edit_check.py"), "timeout": 15}
                    ],
                }
            ]
        },
    }
    return json.dumps(hooks, indent=2) + "\n"


def build_master_skill_md() -> str:
    return """---
name: chandan-adhikary-guidance
description: >-
  Unified SDD-Vibe 1-in-2 workflow, 14-team agentic ecosystem, 32 *-ca-agent
  commands, and brain-agnostic model/effort router. Use when the developer asks
  to activate Chandan-Adhikary-Guidance or SDD-Vibe, plan a project, run a
  frontend-first demo, lock specs with TDD, audit security, or orchestrate
  multi-team workflows.
---

# Chandan-Adhikary-Guidance (Unified SDD-Vibe Master Skill)

This single skill packages the complete **SDD-Vibe 1-in-2 Framework** with **progressive disclosure** so only the needed reference is loaded per phase, keeping context lean and avoiding any skill/command collisions.

## Step 1: Detect & Bootstrap Workspace

Check whether the current workspace already has `docs/spec.md` or `.sdd-vibe`:
- **If missing** and the developer wants to initialize SDD-Vibe here, run:
  ```bash
  python "<skill_dir>/scripts/bootstrap_sdd_vibe.py" --target . --ides all
  ```
  *(Pass `--with-dashboard` only if the developer explicitly asks for the Project Dashboard.)*
- **If present**, proceed directly to Step 2.

## Step 2: Route by 4-Phase 1-in-2 Pipeline (Correct Time, Correct Skill)

Resolve exact active skills anytime via `python scripts/resolve_skills.py --command <cmd> --track <SDLC|ADLC|HYBRID>` (or `--phase <phase>` / `--file <path>`).

| Phase | Trigger / Intent | Active Gate Skills (Mode 1) | Reference to Load |
|---|---|---|---|
| **Phase 0: Intake & Activate** | `/activate-ca-agent`, `SessionStart` | `documentation-sync`, `workflow-deployment-guider` | [references/commands-index.md](references/commands-index.md) |
| **Phase 1: Discovery & Plan** | `/plan-ca-agent`, PRD, HLD/LLD, model selection | `requirements-analysis`, `workflow-deployment-guider`, `prd-writer`, `architecture-review`, `task-planner`, `spec-validator` *(+ `adlc-evals` if ADLC/HYBRID, `fde-engagement` if FDE)* | [references/model-and-effort.md](references/model-and-effort.md) & [references/commands-index.md](references/commands-index.md) |
| **Phase 2: Frontend Sensory Demo** | Stage A UI-first prototype, `/run-ca-agent`, visual check | `ui-fidelity-review`, `accessibility-auditor`, `workflow-deployment-guider`, `debugging-analyst` *(on error)* | [references/commands-index.md](references/commands-index.md) |
| **Phase 3: Spec Lock & TDD** | Approve `docs/features/`, `/tdd-ca-agent`, `/implement-ca-agent`, `/task-ca-agent`, `/testing-ca-agent` | `spec-validator`, `tdd-enforcer`, `task-planner`, `api-contract-review`, `database-migration-review` *(+ `adlc-evals`, `ml-evaluation` if ADLC/HYBRID)* | [references/quality-gates.md](references/quality-gates.md) |
| **Phase 4: Audit & Ship** | `/review-ca-agent`, `/security-audit-ca-agent`, `/verify-ca-agent`, `/release-check-ca-agent`, `/handoff-ca-agent` | `code-reviewer`, `security-auditor`, `spec-validator`, `accessibility-auditor`, `performance-profiler`, `documentation-sync`, `release-validator`, `workflow-deployment-guider` | [references/quality-gates.md](references/quality-gates.md) |
| **Multi-Team Scale (Optional)** | `/team-ecosystem-ca-agent`, 14-team orchestration | `agentic-team-ecosystem`, `workflow-deployment-guider` | [references/team-ecosystem.md](references/team-ecosystem.md) |

> **Lean Solo / MVP Fast-Track (4 Core Commands):** For small prototypes or solo MVPs, run `/activate-ca-agent` → `/plan-ca-agent` → `/run-ca-agent` → `/tdd-ca-agent` + `/verify-ca-agent`, and scale up to the remaining commands or 14-team ecosystem only when needed.

## Step 3: Core Execution Rules

1. **Auto-Effort & Telemetry:** When effort isn't pinned, use `low` (intake/dashboard/gitlogs/activate), `medium` (UI/feature coding), `high` (`/plan-ca-agent`, `/tdd-ca-agent`, `/security-audit-ca-agent`, `/verify-ca-agent`, `/errorlogs-ca-agent`). Log non-zero token usage via `scripts/log_telemetry.py` when present.
2. **Staged Web Development:** Never build backend/auth before Stage A frontend demo is verified on screen.
3. **Templates:** Use [templates/](templates/) for PRDs, feature specs, task contracts, FDE engagements, and completion reports.
4. **Zero-Conflict Guarantee:** Keep all commands under `*-ca-agent` and never install external skills without developer confirmation.
"""


def build_commands_index() -> str:
    cmds_dir = FRAMEWORK_ROOT / ".agents" / "commands"
    cmd_files = sorted(cmds_dir.glob("*-ca-agent.md"))
    lines = [
        f"# {len(cmd_files)} Collision-Free `*-ca-agent` Commands Index",
        "",
        "All commands use the `-ca-agent` suffix so they never collide with built-in IDE slash commands.",
        "",
    ]
    for cmd_file in cmd_files:
        content = cmd_file.read_text(encoding="utf-8", errors="replace").replace("\r\n", "\n")
        # Extract first non-empty heading or description line
        summary = ""
        for raw_line in content.splitlines():
            s = raw_line.strip()
            if not s or s.startswith("---") or s.startswith("#"):
                continue
            if s.startswith("description:"):
                summary = s.split(":", 1)[1].strip().strip('"\'')
                break
            summary = s
            break
        lines.append(f"## `/{cmd_file.stem}`")
        if summary:
            lines.append(f"- **Summary:** {summary}")
        lines.append(f"- **Contract:** `.agents/commands/{cmd_file.name}` (copied on bootstrap)")
        lines.append("")
    return "\n".join(lines)


def build_team_ecosystem_ref() -> str:
    src = FRAMEWORK_ROOT / ".agents" / "skills" / "agentic-team-ecosystem" / "SKILL.md"
    text = src.read_text(encoding="utf-8").replace("\r\n", "\n")
    # Strip frontmatter
    text = re.sub(r"^---\n.*?\n---\n+", "", text, count=1, flags=re.S)
    refs_dir = src.parent / "references"
    extra = ["\n---\n\n## Bundled Team Playbook Summaries\n"]
    if refs_dir.exists():
        for ref_file in sorted(refs_dir.glob("*.md")):
            first_heading = ref_file.stem
            for line in ref_file.read_text(encoding="utf-8", errors="replace").splitlines():
                if line.startswith("# "):
                    first_heading = line[2:].strip()
                    break
            extra.append(f"- **{ref_file.name}**: {first_heading}")
    return text.strip() + "\n" + "\n".join(extra) + "\n"


def build_model_and_effort_ref() -> str:
    src = FRAMEWORK_ROOT / "docs" / "model-compatibility.md"
    return src.read_text(encoding="utf-8").replace("\r\n", "\n")


def build_quality_gates_ref() -> str:
    skills_dir = FRAMEWORK_ROOT / ".agents" / "skills"
    lines = [
        "# Consolidated Quality, Spec, TDD & Security Gates",
        "",
        "This reference consolidates all specialized SDD-Vibe gate skills into one progressive-disclosure manual.",
        "",
    ]
    for skill_dir in sorted(skills_dir.iterdir()):
        if not skill_dir.is_dir() or skill_dir.name == "agentic-team-ecosystem":
            continue
        skill_md = skill_dir / "SKILL.md"
        if not skill_md.exists():
            continue
        raw = skill_md.read_text(encoding="utf-8", errors="replace").replace("\r\n", "\n")
        body = re.sub(r"^---\n.*?\n---\n+", "", raw, count=1, flags=re.S).strip()
        lines.append(f"## Gate Skill: `{skill_dir.name}`")
        lines.append("")
        lines.append(body)
        lines.append("")
        lines.append("---")
        lines.append("")
    return "\n".join(lines)


def build_bootstrap_script() -> str:
    return '''#!/usr/bin/env python3
"""Bootstrap Chandan-Adhikary-Guidance (SDD-Vibe) into any target project.

Usage:
    python bootstrap_sdd_vibe.py --target . --ides all
    python bootstrap_sdd_vibe.py --target /path/to/app --ides claude,cursor --dry-run
"""
from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
from pathlib import Path

SKILL_DIR = Path(__file__).resolve().parent.parent


def ensure_file(path: Path, content: str, dry_run: bool) -> None:
    if path.exists():
        return
    if dry_run:
        print(f"[dry-run] create {path}")
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content.replace("\\r\\n", "\\n"), encoding="utf-8", newline="\\n")
    print(f"created: {path}")


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="Bootstrap Chandan-Adhikary-Guidance into a project.")
    parser.add_argument("--target", default=".", help="Target project root directory")
    parser.add_argument("--ides", default="antigravity", help="Comma-separated IDEs (e.g. all, antigravity,claude,cursor)")
    parser.add_argument("--dry-run", action="store_true", help="Preview changes without writing")
    args = parser.parse_args(argv)

    target = Path(args.target).resolve()
    ensure_file(target / ".sdd-vibe", "framework=SDD-Vibe\\nplugin=chandan-adhikary-guidance\\n", args.dry_run)
    ensure_file(target / "logs" / ".gitkeep", "", args.dry_run)
    ensure_file(target / "docs" / "plan.md", "# Project Plan\\n\\n> Status: DRAFT\\n", args.dry_run)
    ensure_file(target / "docs" / "spec.md", "# Feature Specifications Index\\n\\n| ID | Feature | Status | Spec Path |\\n|---|---|---|---|\\n", args.dry_run)
    ensure_file(target / "docs" / "task.md", "# Active Tasks\\n", args.dry_run)
    ensure_file(target / "docs" / "memory.md", "# Project Memory\\n", args.dry_run)
    ensure_file(target / "docs" / "decision-log.md", "# Decision Log\\n", args.dry_run)
    ensure_file(target / "docs" / "dashboard-inbox.md", "# Dashboard Inbox\\n", args.dry_run)
    ensure_file(target / "docs" / "features" / ".gitkeep", "", args.dry_run)

    # Copy helper scripts into target/scripts/
    for script_name in ("check_docs.py", "check_aeo.py", "log_telemetry.py", "resolve_skills.py", "sync_ide_adapters.py"):
        src = SKILL_DIR / "scripts" / script_name
        dst = target / "scripts" / script_name
        if src.exists() and not dst.exists():
            if args.dry_run:
                print(f"[dry-run] copy {src.name} -> {dst}")
            else:
                dst.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(src, dst)
                print(f"copied: {dst}")

    # Copy skill-triggers.json into target/.agents/skills/skill-triggers.json
    triggers_src = SKILL_DIR / "skill-triggers.json"
    triggers_dst = target / ".agents" / "skills" / "skill-triggers.json"
    if triggers_src.exists() and not triggers_dst.exists():
        if args.dry_run:
            print(f"[dry-run] copy skill-triggers.json -> {triggers_dst}")
        else:
            triggers_dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(triggers_src, triggers_dst)
            print(f"copied: {triggers_dst}")

    # Copy commands into target/.agents/commands/ so sync_ide_adapters.py can wire them
    cmd_src = SKILL_DIR / "commands"
    cmd_dst = target / ".agents" / "commands"
    if cmd_src.exists() and not cmd_dst.exists():
        if args.dry_run:
            print(f"[dry-run] copy commands -> {cmd_dst}")
        else:
            shutil.copytree(cmd_src, cmd_dst)
            print(f"copied commands: {cmd_dst}")

    # Copy templates into target/.agents/templates/
    tpl_src = SKILL_DIR / "templates"
    tpl_dst = target / ".agents" / "templates"
    if tpl_src.exists() and not tpl_dst.exists():
        if args.dry_run:
            print(f"[dry-run] copy templates -> {tpl_dst}")
        else:
            shutil.copytree(tpl_src, tpl_dst)
            print(f"copied templates: {tpl_dst}")

    sync_script = target / "scripts" / "sync_ide_adapters.py"
    if sync_script.exists() and not args.dry_run:
        subprocess.run([sys.executable, str(sync_script), "--ides", args.ides], cwd=str(target), check=False)

    print(f"Bootstrap complete for {target} (ides={args.ides}).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
'''


def build_readme_md(version: str) -> str:
    return f"""# {PLUGIN_DISPLAY_NAME}

Unified, zero-conflict **SDD-Vibe 1-in-2 Engineering Framework** packaged as a single cross-IDE **Plugin** and **Master Skill** (baseline `{version}`).

---

## 0. Prerequisites (Required Before Running)

| Requirement | Version / Floor | Why It Is Needed |
|---|---|---|
| **Python** *(Required)* | `3.10+` | Runs `bootstrap_sdd_vibe.py`, `sync_ide_adapters.py`, `check_docs.py`, `log_telemetry.py`, and safe lifecycle hooks. |
| **Git** *(Recommended)* | `2.30+` | Used for repository root discovery, pre-commit checks, and `/gitlogs-ca-agent`. |
| **Node.js & npm** *(Optional)* | `18+` | Only needed for Stage A web app demos (`/run-ca-agent`) or the optional Project Dashboard. |
| **AI Model / Brain Floor** *(Required)* | `>= 32K` context (`128K+` ideal), tool-calling | `>= 14B` (Lean/UI), `>= 32B` (Standard/SDD-TDD), `>= 70B` or frontier MoE (Full/Architecture & Security); `>= Q4_K_M` / `FP8` for local models. |

Quick check in terminal:
```bash
python --version
git --version
```

---

## 1. Quick Overview: Plugin vs. Skill-Only Mode

| Mode | Best For | What You Install |
|---|---|---|
| **Plugin Mode** | Antigravity & plugin-native IDEs | The full repo (`plugin.json`, `rules/`, `hooks.json`, `skills/{PLUGIN_ID}/`) |
| **Skill-Only Mode** | Claude Code, Cursor, Windsurf, OpenCode, Codex, Firebuff, Copilot | Only the `skills/{PLUGIN_ID}/` folder |
| **Prompt / Context Mode** | Claude (Web/Desktop), ChatGPT, any chat UI | `rules/AGENTS.md` + `skills/{PLUGIN_ID}/SKILL.md` |

---

## 2. How to Install & Connect Across Platforms

### Antigravity (Plugin Mode — Recommended)
1. Clone or copy this repository into your global plugins directory:
   - **macOS / Linux:** `~/.gemini/config/plugins/{PLUGIN_ID}/`
   - **Windows:** `%USERPROFILE%\\.gemini\\config\\plugins\\{PLUGIN_ID}\\`
2. Enable **{PLUGIN_DISPLAY_NAME}** in **Customizations → Plugins** (loads live without restart).
3. In any project chat, say **"Activate Chandan-Adhikary-Guidance"** or run `/activate-ca-agent`.

### Claude Code (CLI & IDE)
- **Global install (all projects):**
  ```bash
  # macOS / Linux
  cp -r skills/{PLUGIN_ID} ~/.claude/skills/{PLUGIN_ID}
  # Windows PowerShell
  Copy-Item -Recurse skills\\{PLUGIN_ID} "$env:USERPROFILE\\.claude\\skills\\{PLUGIN_ID}"
  ```
- **Project-local install:** Copy `skills/{PLUGIN_ID}` into `.claude/skills/{PLUGIN_ID}` inside your repo.
- Run `/activate-ca-agent` (or ask Claude Code to run `python ~/.claude/skills/{PLUGIN_ID}/scripts/bootstrap_sdd_vibe.py --target . --ides claude`).

### Claude (Web / Desktop App)
1. Open **Claude → Projects → Project Knowledge** (or **Settings → Capabilities → Skills** if Skills upload is enabled).
2. Upload/attach:
   - `skills/{PLUGIN_ID}/SKILL.md`
   - `rules/AGENTS.md`
   - (Optional) Zip `skills/{PLUGIN_ID}/` if uploading as a custom Skill package.
3. Start your first message with: `"Follow Chandan-Adhikary-Guidance (SKILL.md) and start Phase 1 discovery."`

### ChatGPT (Web / Desktop / Custom GPT)
1. Create a **Project** or **Custom GPT** (or paste into **Custom Instructions**).
2. Upload `rules/AGENTS.md`, `skills/{PLUGIN_ID}/SKILL.md`, and `skills/{PLUGIN_ID}/references/*.md` to **Knowledge**.
3. In **Instructions**, add:
   `"Follow Chandan-Adhikary-Guidance (SKILL.md): execute the 4-phase 1-in-2 workflow, clarify CRITICAL ambiguities before coding, and use Stage A frontend-first before locking specs."`
4. When using ChatGPT with local/Codex workspace access, run `bootstrap_sdd_vibe.py --target . --ides codex`.

### OpenCode
1. Copy `skills/{PLUGIN_ID}` into `~/.config/opencode/skills/{PLUGIN_ID}` (global) or `.agents/skills/{PLUGIN_ID}` (project).
2. Copy `rules/AGENTS.md` to your project's `AGENTS.md` (or run `bootstrap_sdd_vibe.py --target . --ides all`).
3. Invoke `"Activate Chandan-Adhikary-Guidance"` in OpenCode.

### Firebuff (`frebuff`) & Terminal / Agentic Harnesses
1. Place `skills/{PLUGIN_ID}` in `.agents/skills/{PLUGIN_ID}` at your repository root (standard cross-agent discovery path).
2. Add `rules/AGENTS.md` (or point your harness system prompt to `AGENTS.md`).
3. Run the bootstrapper once per repo:
   ```bash
   python .agents/skills/{PLUGIN_ID}/scripts/bootstrap_sdd_vibe.py --target . --ides all
   ```

### Cursor, Windsurf, Codex & VS Code / GitHub Copilot
1. Copy `skills/{PLUGIN_ID}` into `.agents/skills/{PLUGIN_ID}` (or `~/.codex/skills/{PLUGIN_ID}` for Codex).
2. Run the cross-IDE bootstrapper inside your project:
   ```bash
   python skills/{PLUGIN_ID}/scripts/bootstrap_sdd_vibe.py --target . --ides all
   ```
   This automatically syncs all 32 `*-ca-agent` commands and rules to `.agents/workflows/`, `.claude/`, `.cursor/`, `.windsurf/`, `.codex/`, and `.github/`.

### Local / Open-Weight Models (Ollama, vLLM, LM Studio, Cline, Roo Code)
1. Point your runner's system prompt to `rules/AGENTS.md` + `skills/{PLUGIN_ID}/SKILL.md`.
2. Verify your model meets the capability floor in `skills/{PLUGIN_ID}/references/model-and-effort.md` (`>= 14B` Lean, `>= 32B` Standard, `>= 70B` Full, `>= 32K` context, `>= Q4_K_M` / `FP8`).

---

## 3. How to Run After Installing (3-Step Workflow)

1. **Bootstrap a project (once per repo):**
   Say **"Activate Chandan-Adhikary-Guidance"** or run:
   ```bash
   python <path-to-skill>/scripts/bootstrap_sdd_vibe.py --target . --ides all
   ```
   This creates `.sdd-vibe`, `docs/` (`plan.md`, `spec.md`, `task.md`, `memory.md`, `decision-log.md`, `features/`), `logs/`, `scripts/`, and all 32 `*-ca-agent` commands.
2. **Follow the 4-Phase 1-in-2 Pipeline:**
   - **Phase 1 (Plan):** `/plan-ca-agent` — Domain knowledge, HLD/LLD, ambiguity grilling.
   - **Phase 2 (Frontend Demo):** `/run-ca-agent` — Stage A UI-first sensory verification.
   - **Phase 3 (Spec Lock & TDD):** `/tdd-ca-agent` & `/implement-ca-agent` — Lock `docs/features/` and build backend/auth with Red-Green-Refactor.
   - **Phase 4 (Audit & Ship):** `/review-ca-agent`, `/security-audit-ca-agent`, `/verify-ca-agent`, `/release-check-ca-agent`.
3. **Optional 14-Team Scale:** Invoke `/team-ecosystem-ca-agent` when orchestrating full multi-team SaaS, E-commerce, App, ML/DL, CV, or OS builds.

### Lean Quick-Start Profile (Solo / MVP Fast-Track — 4 Core Commands)
Building a solo MVP or rapid prototype? You do **not** need all 32 commands on day one. Run the entire 1-in-2 loop with just **4 core commands**:
1. **`/activate-ca-agent`** — Bootstrap `.sdd-vibe`, `docs/`, `logs/`, and IDE adapters.
2. **`/plan-ca-agent`** — Formulate system design + create 1 `PROTOTYPE` spec in `docs/features/`.
3. **`/run-ca-agent`** — Build and visually verify the Stage A frontend-first sensory demo (`:3000`).
4. **`/tdd-ca-agent`** → **`/verify-ca-agent`** — Lock the spec (`APPROVED`), run Red-Green-Refactor for backend/auth, and verify all `AC-*` gates.
*(Scale up to `/dashboard-ca-agent`, `/security-audit-ca-agent`, or `/team-ecosystem-ca-agent` only when your project grows.)*

---

## 4. Zero-Conflict Guarantees
- **Single Skill Entry:** All 19 internal gate skills are consolidated into `references/` with progressive disclosure.
- **Collision-Free Commands:** All 32 slash commands (18 canonical + 14 direct `/team-1-ca-agent`..`/team-14-ca-agent`) use the `*-ca-agent` suffix so they never shadow IDE commands (`/plan`, `/review`, `/plugin`, etc.).
- **Workspace-Scoped Rules & Hooks:** Dormant in unrelated repositories until `.sdd-vibe` or `docs/spec.md` is present.
"""


def build_gitignore() -> str:
    return "logs/*.log\n__pycache__/\n*.pyc\n.env\n.DS_Store\n"


def validate_bundle(out_dir: Path) -> list[str]:
    errors: list[str] = []
    pj_path = out_dir / "plugin.json"
    if not pj_path.exists():
        return ["Missing plugin.json"]
    pj = json.loads(pj_path.read_text(encoding="utf-8"))
    unknown = set(pj.keys()) - ALLOWED_PLUGIN_JSON_KEYS
    if unknown:
        errors.append(f"Unknown top-level keys in plugin.json: {sorted(unknown)}")
    if pj.get("name") != PLUGIN_ID:
        errors.append(f"plugin.json name must be '{PLUGIN_ID}', got {pj.get('name')!r}")

    skill_md = out_dir / "skills" / PLUGIN_ID / "SKILL.md"
    if not skill_md.exists():
        errors.append(f"Missing {skill_md}")
    else:
        text = skill_md.read_text(encoding="utf-8")
        if f"name: {PLUGIN_ID}" not in text:
            errors.append(f"SKILL.md missing 'name: {PLUGIN_ID}' frontmatter")
        for match in re.finditer(r"\[[^\]]+\]\(([^)]+)\)", text):
            rel = match.group(1)
            if rel.startswith(("http://", "https://")):
                continue
            target = (skill_md.parent / rel).resolve()
            if not target.exists():
                errors.append(f"Broken relative link in SKILL.md: {rel}")

    return errors


def build(out_dir: Path) -> None:
    version = load_version()
    skill_root = out_dir / "skills" / PLUGIN_ID

    write_lf(out_dir / "plugin.json", build_plugin_json(version))
    write_lf(out_dir / "README.md", build_readme_md(version))
    write_lf(out_dir / ".gitignore", build_gitignore())
    license_src = REPO_ROOT / "LICENSE.md"
    if license_src.exists():
        write_lf(out_dir / "LICENSE.md", license_src.read_text(encoding="utf-8"))

    write_lf(out_dir / "rules" / "AGENTS.md", build_rules_agents_md())
    write_lf(out_dir / "hooks.json", build_hooks_json())

    write_lf(skill_root / "SKILL.md", build_master_skill_md())
    write_lf(skill_root / "references" / "commands-index.md", build_commands_index())
    write_lf(skill_root / "references" / "team-ecosystem.md", build_team_ecosystem_ref())
    write_lf(skill_root / "references" / "model-and-effort.md", build_model_and_effort_ref())
    write_lf(skill_root / "references" / "quality-gates.md", build_quality_gates_ref())
    write_lf(skill_root / "scripts" / "bootstrap_sdd_vibe.py", build_bootstrap_script())

    # Copy *-ca-agent.md commands for bootstrapper
    cmd_src = FRAMEWORK_ROOT / ".agents" / "commands"
    cmd_dst = skill_root / "commands"
    if cmd_dst.exists():
        shutil.rmtree(cmd_dst)
    if cmd_src.exists():
        cmd_dst.mkdir(parents=True, exist_ok=True)
        for cmd_file in sorted(cmd_src.glob("*-ca-agent.md")):
            shutil.copy2(cmd_file, cmd_dst / cmd_file.name)

    # Copy templates
    tpl_src = FRAMEWORK_ROOT / ".agents" / "templates"
    tpl_dst = skill_root / "templates"
    if tpl_dst.exists():
        shutil.rmtree(tpl_dst)
    if tpl_src.exists():
        shutil.copytree(tpl_src, tpl_dst)

    # Copy runtime helper scripts & skill trigger registry
    for name in ("check_docs.py", "check_aeo.py", "ai_security_check.py", "log_telemetry.py", "resolve_skills.py", "sync_ide_adapters.py"):
        src = FRAMEWORK_ROOT / "scripts" / name
        if src.exists():
            shutil.copy2(src, skill_root / "scripts" / name)

    triggers_src = FRAMEWORK_ROOT / ".agents" / "skills" / "skill-triggers.json"
    if triggers_src.exists():
        shutil.copy2(triggers_src, skill_root / "skill-triggers.json")


def install_global(out_dir: Path) -> Path:
    plugins_root = Path.home() / ".gemini" / "config" / "plugins"
    target = plugins_root / PLUGIN_ID
    if plugins_root.exists():
        for existing in plugins_root.iterdir():
            if not existing.is_dir() or existing == target:
                continue
            pj = existing / "plugin.json"
            if pj.exists():
                try:
                    data = json.loads(pj.read_text(encoding="utf-8"))
                    if data.get("name") == PLUGIN_ID:
                        raise RuntimeError(f"Name collision with existing plugin at {existing}")
                except json.JSONDecodeError:
                    pass
    if target.exists():
        shutil.rmtree(target)
    shutil.copytree(out_dir, target)
    return target


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="Build Chandan-Adhikary-Guidance plugin & skill bundle.")
    parser.add_argument("--out", default="D:/CONTRIBUTION/Chandan-Adhikary-Guidance", help="Output plugin directory")
    parser.add_argument("--validate", action="store_true", help="Validate generated plugin manifest & links")
    parser.add_argument("--install-global", action="store_true", help="Install into ~/.gemini/config/plugins/")
    parser.add_argument("--skill-only", default="", help="Export only skills/chandan-adhikary-guidance/ to this path")
    args = parser.parse_args(argv)

    out_dir = Path(args.out).resolve()
    build(out_dir)
    print(f"Built {PLUGIN_DISPLAY_NAME} at {out_dir}")

    if args.validate:
        errors = validate_bundle(out_dir)
        if errors:
            for err in errors:
                print(f"ERROR: {err}", file=sys.stderr)
            return 1
        print("Validation passed: plugin.json, SKILL.md, and all relative links are valid.")

    if args.install_global:
        installed = install_global(out_dir)
        print(f"Installed globally at {installed}")

    if args.skill_only:
        skill_dst = Path(args.skill_only).resolve()
        if skill_dst.exists():
            shutil.rmtree(skill_dst)
        shutil.copytree(out_dir / "skills" / PLUGIN_ID, skill_dst)
        print(f"Exported standalone skill to {skill_dst}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
