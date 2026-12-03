#!/usr/bin/env python3
"""SessionStart hook: verify framework root, canonical docs, and IDE discovery."""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent


def main() -> int:
    is_sdd = (ROOT / "docs" / "spec.md").exists()
    framework = "SDD-Vibe" if is_sdd else "Vibe Coding"
    required = [
        ROOT / "AGENTS.md",
        ROOT / "docs" / "INDEX.md",
        ROOT / "docs" / "rules.md",
        ROOT / "docs" / "memory.md",
        ROOT / "docs" / "features",
        ROOT / ".agents" / "workflows",
        ROOT / ".agents" / "skills",
    ]
    if is_sdd:
        required.append(ROOT / "docs" / "spec.md")

    missing = [str(p.relative_to(ROOT)) for p in required if not p.exists()]
    adapters_synced = any((ROOT / d).exists() for d in (".claude", ".cursor", ".windsurf"))
    inbox_file = ROOT / "docs" / "dashboard-inbox.md"
    pending_inbox_count = 0
    if inbox_file.exists():
        for line in inbox_file.read_text(encoding="utf-8", errors="ignore").splitlines():
            if line.startswith("| REQ-") and ("PENDING" in line or "IN_PROGRESS" in line):
                pending_inbox_count += 1
    status = {
        "framework": framework,
        "root": str(ROOT),
        "git_present": (ROOT / ".git").exists(),
        "adapters_synced": adapters_synced,
        "memory_file": "docs/memory.md" if (ROOT / "docs" / "memory.md").exists() else None,
        "pending_inbox_count": pending_inbox_count,
        "intent_brief_present": (ROOT / ".agents" / "templates" / "DEVELOPER-INTENT-BRIEF.md").exists(),
        "missing": missing,
        "skill_resolver": "python scripts/resolve_skills.py --phase phase-0-intake --track SDLC",
    }
    registry_file = ROOT / ".agents" / "skills" / "skill-triggers.json"
    if registry_file.exists():
        scripts_dir = str(ROOT / "scripts")
        if scripts_dir not in sys.path:
            sys.path.insert(0, scripts_dir)
        from resolve_skills import resolve_skills

        status["phase_0_skills"] = [s["name"] for s in resolve_skills(phase="phase-0-intake")["active"]]
    if not adapters_synced:
        status["activation_hint"] = (
            "Type 'activate ca agents' (or /activate-ca-agent) in chat, "
            "or run .\\activate-ca-agents.bat / ./activate-ca-agents "
            "(or python scripts/init_project.py --ides all) in terminal."
        )
    if missing:
        print(f"[session_start] WARN ({framework}): missing {', '.join(missing)}", file=sys.stderr)
    else:
        print(json.dumps(status))
    return 0


if __name__ == "__main__":
    sys.exit(main())
