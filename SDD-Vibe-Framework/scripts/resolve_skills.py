#!/usr/bin/env python3
"""Deterministic Skill Trigger Resolver for SDD-Vibe.

Resolves which core skills should be active vs. dormant for a given
phase, *-ca-agent command, lifecycle track (SDLC/ADLC/HYBRID), FDE overlay,
or edited file path using .agents/skills/skill-triggers.json.

Usage:
    python scripts/resolve_skills.py --command /tdd-ca-agent --track SDLC
    python scripts/resolve_skills.py --phase phase-1-plan --track ADLC --fde
    python scripts/resolve_skills.py --file docs/features/001-auth.md --json
"""
from __future__ import annotations

import argparse
import fnmatch
import json
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
REGISTRY_PATH = ROOT / ".agents" / "skills" / "skill-triggers.json"

DOMAIN_TRACK_MAP: dict[str, dict[str, Any]] = {
    "saas": {"canonical": "SaaS & Web Apps", "recommended_track": "SDLC", "teams": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]},
    "ecommerce": {"canonical": "E-commerce & Brand/Product/Service", "recommended_track": "SDLC", "teams": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]},
    "brand": {"canonical": "E-commerce & Brand/Product/Service", "recommended_track": "SDLC", "teams": [1, 2, 3, 11, 12, 13, 14]},
    "software": {"canonical": "Software & App Development", "recommended_track": "SDLC", "teams": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14]},
    "app": {"canonical": "Software & App Development", "recommended_track": "SDLC", "teams": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14]},
    "ml": {"canonical": "ML / Deep Learning / Data Science", "recommended_track": "HYBRID", "teams": [1, 2, 4, 5, 7, 8, 9, 10, 11, 12, 14]},
    "agents": {"canonical": "Agents Creations", "recommended_track": "ADLC", "teams": [1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 14]},
    "llm": {"canonical": "LLMs Model Making, Fine-Tuning, Features Engineering & Mapping", "recommended_track": "ADLC", "teams": [1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14], "docs": ["docs/llm-fine-tuning.md", "docs/feature-engineering.md"]},
    "fine-tuning": {"canonical": "LLMs Model Making, Fine-Tuning, Features Engineering & Mapping", "recommended_track": "ADLC", "teams": [1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14], "docs": ["docs/llm-fine-tuning.md", "docs/feature-engineering.md"]},
    "feature-engineering": {"canonical": "LLMs Model Making, Fine-Tuning, Features Engineering & Mapping", "recommended_track": "HYBRID", "teams": [1, 2, 4, 5, 7, 8, 9, 10, 11, 12, 14], "docs": ["docs/feature-engineering.md"]},
    "aiml": {"canonical": "AI / ML Development", "recommended_track": "HYBRID", "teams": [1, 2, 4, 5, 7, 8, 9, 10, 11, 12, 14], "docs": ["docs/feature-engineering.md"]},
    "genai": {"canonical": "Generative AI Development", "recommended_track": "HYBRID", "teams": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14], "docs": ["docs/llm-fine-tuning.md"]},
    "automation": {"canonical": "AI Automations", "recommended_track": "ADLC", "teams": [1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 14]},
    "cv": {"canonical": "Computer Vision (CV)", "recommended_track": "HYBRID", "teams": [1, 2, 4, 5, 7, 8, 9, 10, 11, 14]},
    "os": {"canonical": "Operating System (OS) & Systems", "recommended_track": "SDLC", "teams": [1, 2, 4, 5, 6, 7, 8, 11, 14]},
}


def load_registry(registry_path: Path = REGISTRY_PATH) -> dict[str, Any]:
    """Load the machine-readable skill trigger registry."""
    return json.loads(registry_path.read_text(encoding="utf-8"))


def _normalize_command(command: str | None) -> str | None:
    if not command:
        return None
    cmd = command.strip()
    return cmd if cmd.startswith("/") else f"/{cmd}"


def _normalize_rel_path(file_path: str) -> str:
    norm = file_path.strip().replace("\\", "/")
    root_posix = ROOT.as_posix().rstrip("/") + "/"
    if norm.lower().startswith(root_posix.lower()):
        norm = norm[len(root_posix):]
    return norm.lstrip("./")


def _matches_file(file_path: str, globs: list[str]) -> bool:
    if not globs:
        return False
    norm = _normalize_rel_path(file_path)
    basename = Path(norm).name
    for pattern in globs:
        if fnmatch.fnmatch(norm, pattern) or fnmatch.fnmatch(basename, pattern):
            return True
    return False


def _normalize_team(team: str | None) -> str | None:
    if not team:
        return None
    t = team.strip().lower()
    if t.isdigit():
        return f"team-{t}"
    return t if t.startswith("team-") else f"team-{t}"


def resolve_skills(
    *,
    phase: str | None = None,
    command: str | None = None,
    team: str | None = None,
    domain: str | None = None,
    track: str | None = None,
    fde: bool = False,
    files: list[str] | None = None,
    registry: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Partition all registered skills into active/dormant and attach 1:1 team & best git refs."""
    reg = registry if registry is not None else load_registry()
    skills_map: dict[str, dict[str, Any]] = reg.get("skills", {})
    team_map: dict[str, dict[str, Any]] = reg.get("team_mapping", {})
    cmd_team_map: dict[str, dict[str, Any]] = reg.get("command_team_map", {})

    norm_cmd = _normalize_command(command)
    norm_team = _normalize_team(team)
    norm_domain = domain.strip().lower() if domain else None
    domain_context = {"domain_key": norm_domain, **DOMAIN_TRACK_MAP[norm_domain]} if norm_domain and norm_domain in DOMAIN_TRACK_MAP else None
    if track:
        norm_track = track.upper()
    elif domain_context:
        norm_track = domain_context["recommended_track"]
    else:
        norm_track = "SDLC"
    file_list = [f for f in (files or []) if f]

    # Resolve team_context & best_git_refs
    team_context: dict[str, Any] | None = None
    best_git_refs: list[dict[str, Any]] = []
    effective_commands: list[str] = [norm_cmd] if norm_cmd else []

    if norm_team and norm_team in team_map:
        tcfg = team_map[norm_team]
        team_context = {"team_id": norm_team, **tcfg}
        if tcfg.get("best_git_ref"):
            best_git_refs.append(tcfg["best_git_ref"])
        if not norm_cmd:
            effective_commands.extend(tcfg.get("paired_commands", []))
    elif norm_cmd and norm_cmd in cmd_team_map:
        ccfg = cmd_team_map[norm_cmd]
        team_context = {"command": norm_cmd, **ccfg}
        if ccfg.get("best_git_ref"):
            best_git_refs.append(ccfg["best_git_ref"])
    elif norm_cmd:
        for tid, tcfg in team_map.items():
            if (tcfg.get("command") or "").strip().lower() == norm_cmd.lower():
                team_context = {"team_id": tid, **tcfg}
                if tcfg.get("best_git_ref"):
                    best_git_refs.append(tcfg["best_git_ref"])
                effective_commands.extend(tcfg.get("paired_commands", []))
                break

    active: list[dict[str, Any]] = []
    dormant: list[dict[str, Any]] = []

    for name, cfg in skills_map.items():
        allowed_tracks = [t.upper() for t in cfg.get("tracks", ["SDLC", "ADLC", "HYBRID"])]
        req_overlay = cfg.get("requires_overlay")
        mode = cfg.get("mode", "mode-1-auto")

        # Gate 1: Track & FDE overlay eligibility
        if norm_track not in allowed_tracks:
            dormant.append({"name": name, "reason": f"Track {norm_track} not in {allowed_tracks}"})
            continue
        if req_overlay == "FDE" and not fde:
            dormant.append({"name": name, "reason": "Requires FDE overlay (--fde)"})
            continue

        # Gate 2: Explicit-only skills (Mode 3) trigger on /team-ecosystem-ca-agent or --team
        if mode == "mode-3-explicit":
            if (norm_cmd and norm_cmd in cfg.get("commands", [])) or (norm_team and norm_team in team_map):
                reason = f"Explicit team {norm_team}" if norm_team else f"Explicit command {norm_cmd}"
                active.append(_build_entry(name, cfg, reason))
            else:
                dormant.append({"name": name, "reason": "Mode 3 explicit-only (requires /team-ecosystem-ca-agent or /team-N-ca-agent)"})
            continue

        # Gate 3: Match command(s), phase, or file globs
        reasons: list[str] = []
        for cmd in effective_commands:
            if cmd in cfg.get("commands", []):
                reasons.append(f"command {cmd}")
                break
        if phase and phase in cfg.get("phases", []):
            reasons.append(f"phase {phase}")
        for fp in file_list:
            if _matches_file(fp, cfg.get("file_globs", [])):
                reasons.append(f"file {_normalize_rel_path(fp)}")
                break

        if reasons:
            active.append(_build_entry(name, cfg, ", ".join(reasons)))
        else:
            dormant.append({"name": name, "reason": "No matching phase, command, or file trigger"})

    active.sort(key=lambda item: (item["priority"], item["name"]))
    dormant.sort(key=lambda item: item["name"])

    return {
        "track": norm_track,
        "domain_context": domain_context,
        "context": {
            "phase": phase,
            "command": norm_cmd,
            "team": norm_team,
            "domain": norm_domain,
            "track": norm_track,
            "fde": fde,
            "files": [_normalize_rel_path(f) for f in file_list],
        },
        "team_context": team_context,
        "best_git_refs": best_git_refs,
        "active": active,
        "dormant": dormant,
    }


def _build_entry(name: str, cfg: dict[str, Any], matched_by: str) -> dict[str, Any]:
    return {
        "name": name,
        "skill_path": f".agents/skills/{name}/SKILL.md",
        "mode": cfg.get("mode", "mode-1-auto"),
        "priority": int(cfg.get("priority", 100)),
        "matched_by": matched_by,
        "why_now": cfg.get("why_now", ""),
    }


def resolve_for_file(file_path: str, track: str = "SDLC", fde: bool = False) -> list[dict[str, Any]]:
    """Convenience helper for PostToolUse hooks to resolve file-triggered skills."""
    result = resolve_skills(track=track, fde=fde, files=[file_path])
    return result["active"]


def format_disclosure(result: dict[str, Any]) -> str:
    """Format active skills, team context, and Rank #1 GitHub references."""
    lines: list[str] = []
    dc = result.get("domain_context")
    if dc:
        lines.append(
            f"Domain Track: {dc['canonical']} ({dc['domain_key']}) | "
            f"Recommended Lifecycle: {dc['recommended_track']} | Eligible Teams: {dc['teams']}"
        )
    tc = result.get("team_context")
    if tc:
        label = tc.get("team_name") or tc.get("command")
        playbook = tc.get("playbook", "")
        lines.append(f"Team Context: {label} | Playbook: {playbook}")
    for ref in result.get("best_git_refs", []):
        lines.append(
            f"Best Git Reference: {ref['repo']} ({ref['url']}) [{ref['tier']}] — {ref['reason']}"
        )
    for item in result["active"]:
        mode_label = "Mode 3 (developer-instructed)" if item["mode"] == "mode-3-explicit" else "Mode 1"
        lines.append(
            f"Skill: {item['name']} | Ecosystem: Core | Why Now: {item['why_now']} "
            f"({item['matched_by']}) | Mode: {mode_label}"
        )
    if not result["active"]:
        lines.append("No Core skills matched the provided context.")
    return "\n".join(lines)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Resolve active SDD-Vibe skills for the current context.")
    parser.add_argument("--phase", help="SDD-Vibe phase (e.g. phase-1-plan)")
    parser.add_argument("--command", help="Slash command (e.g. /tdd-ca-agent)")
    parser.add_argument("--team", help="Agentic ecosystem team (e.g. team-4 or 4)")
    parser.add_argument("--domain", help="Domain track (e.g. saas, agents, llm, aiml, genai, automation, cv, os)")
    parser.add_argument("--track", default=None, choices=["SDLC", "ADLC", "HYBRID"], help="Lifecycle track")
    parser.add_argument("--fde", action="store_true", help="Enable FDE overlay")
    parser.add_argument("--file", action="append", dest="files", default=[], help="Modified or inspected file path")
    parser.add_argument("--json", action="store_true", help="Output machine-readable JSON")
    args = parser.parse_args(argv)

    result = resolve_skills(
        phase=args.phase,
        command=args.command,
        team=args.team,
        domain=args.domain,
        track=args.track,
        fde=args.fde,
        files=args.files,
    )
    if args.json:
        print(json.dumps(result, indent=2))
    else:
        print(format_disclosure(result))
    return 0


if __name__ == "__main__":
    sys.exit(main())
