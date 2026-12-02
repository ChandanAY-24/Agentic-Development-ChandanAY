#!/usr/bin/env python3
"""PostToolUse hook: run docs conformance check when docs/ or .agents/ files are edited."""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent


def _extract_edited_path(payload: dict) -> str | None:
    for key in ("Path", "path", "file_path", "TargetFile", "target_file"):
        val = payload.get(key)
        if isinstance(val, str) and val.strip():
            return val.strip()
    tool_input = payload.get("tool_input")
    if isinstance(tool_input, dict):
        for key in ("Path", "path", "file_path", "TargetFile", "target_file"):
            val = tool_input.get(key)
            if isinstance(val, str) and val.strip():
                return val.strip()
    return None


def _emit_skill_advisory(edited_path: str | None) -> None:
    if not edited_path or not (ROOT / ".agents" / "skills" / "skill-triggers.json").exists():
        return
    scripts_dir = str(ROOT / "scripts")
    if scripts_dir not in sys.path:
        sys.path.insert(0, scripts_dir)
    from resolve_skills import resolve_for_file

    matches = resolve_for_file(edited_path)
    if matches:
        names = ", ".join(m["name"] for m in matches)
        print(
            f"[skill-trigger] Advisory for {edited_path}: consider invoking {names} "
            f"(python scripts/resolve_skills.py --file {edited_path})",
            file=sys.stderr,
        )


def main() -> int:
    raw = sys.stdin.read().strip()
    if raw:
        try:
            payload = json.loads(raw)
        except json.JSONDecodeError:
            payload = {"raw": raw}
        if isinstance(payload, dict):
            _emit_skill_advisory(_extract_edited_path(payload))
        text = json.dumps(payload).replace("\\", "/")
        if not any(seg in text for seg in ("docs/", ".agents/", "AGENTS.md")):
            return 0

    checker = ROOT / "scripts" / "check_docs.py"
    if not checker.exists():
        return 0
    proc = subprocess.run([sys.executable, str(checker)], cwd=ROOT, capture_output=True, text=True)
    if proc.returncode != 0:
        print(proc.stdout or proc.stderr, file=sys.stderr)
        return proc.returncode
    return 0


if __name__ == "__main__":
    sys.exit(main())
