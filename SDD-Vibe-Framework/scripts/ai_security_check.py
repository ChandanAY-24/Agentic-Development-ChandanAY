#!/usr/bin/env python3
"""Zero-dependency Universal AI & Application Security Static Scanner.

Scans code, configs, and logs/*.log for:
  - Hardcoded API / model provider / cloud keys (sk-, hf_, AIza, ghp_, AKIA)
  - Unsafe model / data deserialization (pickle.load, torch.load without weights_only=True, yaml.load without SafeLoader)
  - Unsafe shell execution or TLS verification bypasses (shell=True, verify=False, NODE_TLS_REJECT_UNAUTHORIZED=0)

Usage:
    python scripts/ai_security_check.py
    python scripts/ai_security_check.py --path . --json
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any

DEFAULT_ROOT = Path(__file__).resolve().parent.parent
SKIP_DIRS = {".git", "node_modules", "dist", "build", "__pycache__", ".venv", "venv", "fixtures"}
CODE_EXTS = {".py", ".js", ".ts", ".tsx", ".jsx", ".mjs", ".cjs", ".sh", ".ps1", ".yaml", ".yml", ".json", ".env", ".log"}

RULES: list[tuple[str, str, re.Pattern[str], str]] = [
    (
        "AISEC-001",
        "CRITICAL",
        re.compile(r"""(?:["'])(?:sk-[A-Za-z0-9_-]{20,}|hf_[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{35}|ghp_[A-Za-z0-9]{30,}|AKIA[0-9A-Z]{16})(?:["'])"""),
        "Hardcoded API/model/cloud credential literal detected; use environment injection or a secret store.",
    ),
    (
        "AISEC-002",
        "HIGH",
        re.compile(r"\bpickle\.(?:load|loads)\s*\("),
        "Unsafe pickle deserialization can execute arbitrary code; use safetensors or JSON.",
    ),
    (
        "AISEC-003",
        "HIGH",
        re.compile(r"\btorch\.load\s*\((?![^)]*weights_only\s*=\s*True)[^)]*\)"),
        "torch.load() without weights_only=True risks arbitrary code execution on untrusted checkpoints.",
    ),
    (
        "AISEC-004",
        "HIGH",
        re.compile(r"\byaml\.load\s*\((?![^)]*(?:SafeLoader|CSafeLoader))[^)]*\)"),
        "yaml.load() without SafeLoader risks code execution; use yaml.safe_load().",
    ),
    (
        "AISEC-005",
        "MEDIUM",
        re.compile(r"\bsubprocess\.[A-Za-z_]+\s*\([^)]*shell\s*=\s*True"),
        "subprocess call with shell=True risks command injection; pass an argument list instead.",
    ),
    (
        "AISEC-006",
        "HIGH",
        re.compile(r"(?:\bverify\s*=\s*False\b|NODE_TLS_REJECT_UNAUTHORIZED\s*=\s*['\"]?0\b)"),
        "TLS certificate verification disabled; restore strict certificate validation.",
    ),
]


def scan_path(target: Path) -> list[dict[str, Any]]:
    """Scan files under target and return structured security findings."""
    findings: list[dict[str, Any]] = []
    if target.is_file():
        files = [target]
        base = target.parent
    else:
        base = target
        files = [
            p for p in sorted(target.rglob("*"))
            if p.is_file()
            and not (set(p.parts) & SKIP_DIRS)
            and p.suffix.lower() in CODE_EXTS
            and p.name != "ai_security_check.py"
        ]

    for file_path in files:
        try:
            text = file_path.read_text(encoding="utf-8", errors="replace")
        except OSError:
            continue
        rel = file_path.relative_to(base).as_posix() if file_path != target else file_path.name
        for lineno, line in enumerate(text.splitlines(), start=1):
            for rule_id, severity, pattern, message in RULES:
                if pattern.search(line):
                    findings.append({
                        "rule": rule_id,
                        "severity": severity,
                        "file": rel,
                        "line": lineno,
                        "message": message,
                    })
    return findings


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Universal AI & Application Security Static Scanner")
    parser.add_argument("--path", default=str(DEFAULT_ROOT), help="Directory or file to scan")
    parser.add_argument("--json", action="store_true", help="Output JSON report")
    args = parser.parse_args(argv)

    target = Path(args.path).resolve()
    findings = scan_path(target)

    if args.json:
        print(json.dumps({"target": str(target), "findings": findings, "count": len(findings)}, indent=2))
    elif findings:
        for f in findings:
            print(f"{f['severity']} [{f['rule']}] {f['file']}:{f['line']} — {f['message']}")
        print(f"ai_security_check: FAILED - {len(findings)} finding(s)")
    else:
        print(f"ai_security_check: OK - 0 finding(s)")

    return 1 if findings else 0


if __name__ == "__main__":
    sys.exit(main())
