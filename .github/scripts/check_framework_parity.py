#!/usr/bin/env python3
"""Verify shared tooling and dashboard files stay identical across both frameworks."""

from __future__ import annotations

import hashlib
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SDD = ROOT / "SDD-Vibe-Framework"
ADF = ROOT / "Agentic-Development-Framework"

SHARED_SCRIPTS = [
    "build_plugin.py",
    "check_aeo.py",
    "embed_3d_diagrams.py",
    "generate_3d_diagrams.py",
    "log_telemetry.py",
    "manifest.py",
    "resolve_skills.py",
    "run-tests.js",
    "sync_ide_adapters.py",
]

DASHBOARD_IGNORE = {"node_modules", "dist", ".dashboard-state.json", "local-dashboard-logs"}
DASHBOARD_IGNORE_SUFFIXES = {".db", ".db-shm", ".db-wal", ".sqlite", ".log"}

# Files in project-dashboard that intentionally carry framework-specific branding/logic
FRAMEWORK_SPECIFIC_DASHBOARD_FILES = {
    "backend/.env.example",
    "backend/package-lock.json",
    "backend/src/services/agentBridge.ts",
    "backend/src/services/chatOrchestrator.ts",
    "backend/src/services/workspaceScanner.ts",
    "backend/src/services/workspaceSync.ts",
    "backend/tests/api.test.ts",
    "frontend/index.html",
    "frontend/src/pages/HomePage.tsx",
    "frontend/src/pages/ProjectsPage.tsx",
    "frontend/src/pages/SettingsPage.tsx",
    "frontend/src/pages/SignInPage.tsx",
    "frontend/vite.config.ts",
}


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def collect_dashboard_files(base: Path) -> dict[str, Path]:
    dash = base / "project-dashboard"
    files: dict[str, Path] = {}
    for p in dash.rglob("*"):
        if not p.is_file():
            continue
        rel = p.relative_to(dash)
        if any(part in DASHBOARD_IGNORE for part in rel.parts):
            continue
        if any(p.name.endswith(s) for s in DASHBOARD_IGNORE_SUFFIXES):
            continue
        rel_posix = rel.as_posix()
        if rel_posix in FRAMEWORK_SPECIFIC_DASHBOARD_FILES:
            continue
        files[rel_posix] = p
    return files


def main() -> int:
    mismatches: list[str] = []

    for script in SHARED_SCRIPTS:
        a = SDD / "scripts" / script
        b = ADF / "scripts" / script
        if not a.exists() or not b.exists():
            mismatches.append(f"Missing shared script: scripts/{script}")
        elif sha256(a) != sha256(b):
            mismatches.append(f"Script drift detected: scripts/{script}")

    sdd_dash = collect_dashboard_files(SDD)
    adf_dash = collect_dashboard_files(ADF)
    all_keys = sorted(set(sdd_dash) | set(adf_dash))
    for key in all_keys:
        if key not in sdd_dash:
            mismatches.append(f"Only in Agentic-Development-Framework/project-dashboard: {key}")
        elif key not in adf_dash:
            mismatches.append(f"Only in SDD-Vibe-Framework/project-dashboard: {key}")
        elif sha256(sdd_dash[key]) != sha256(adf_dash[key]):
            mismatches.append(f"Dashboard drift detected: project-dashboard/{key}")

    if mismatches:
        print("check_framework_parity: FAILED")
        for item in mismatches:
            print(f"  - {item}")
        return 1

    print(
        f"check_framework_parity: OK ({len(SHARED_SCRIPTS)} shared scripts, "
        f"{len(all_keys)} shared dashboard files in sync)"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
