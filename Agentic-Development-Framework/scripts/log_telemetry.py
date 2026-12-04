#!/usr/bin/env python3
"""Log AI token telemetry to Project Dashboard (or logs/telemetry.jsonl if offline).

Supports automatic effort/tier adjustment when --tier or --effort is not explicitly
set by the developer, and skips zero-token no-op events to keep telemetry lean.

Usage:
    python scripts/log_telemetry.py --command /plan-ca-agent --input 12000 --output 3400 --cached 4000
    python scripts/log_telemetry.py --model claude-sonnet-4 --tier full --effort high --input 8000 --output 2000
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

COMMAND_EFFORT_MAP: dict[str, tuple[str, str]] = {
    "/plan-ca-agent": ("high", "full"),
    "/tdd-ca-agent": ("high", "full"),
    "/security-audit-ca-agent": ("high", "full"),
    "/verify-ca-agent": ("high", "full"),
    "/release-check-ca-agent": ("high", "full"),
    "/errorlogs-ca-agent": ("high", "full"),
    "/review-ca-agent": ("high", "full"),
    "/change-request-ca-agent": ("high", "full"),
    "/activate-ca-agent": ("low", "lean"),
    "/dashboard-ca-agent": ("low", "lean"),
    "/run-ca-agent": ("low", "lean"),
    "/gitlogs-ca-agent": ("low", "lean"),
    "/spec-check-ca-agent": ("low", "lean"),
    "/handoff-ca-agent": ("low", "lean"),
    "/implement-ca-agent": ("medium", "standard"),
    "/task-ca-agent": ("medium", "standard"),
    "/testing-ca-agent": ("medium", "standard"),
    "/team-ecosystem-ca-agent": ("medium", "standard"),
}

EFFORT_TO_TIER = {"low": "lean", "medium": "standard", "high": "full"}
TIER_TO_EFFORT = {"lean": "low", "standard": "medium", "full": "high"}


def resolve_effort_and_tier(command: str, tier: str, effort: str) -> tuple[str, str, bool]:
    """Resolve (effort, tier, auto_adjusted) from explicit args, env, or command defaults."""
    env_tier = os.environ.get("SDD_TIER", "").strip().lower()
    env_effort = os.environ.get("SDD_EFFORT", "").strip().lower()

    cmd_key = command.strip().split()[0].lower() if command.strip() else ""
    default_effort, default_tier = COMMAND_EFFORT_MAP.get(cmd_key, ("medium", "standard"))

    resolved_tier = tier if tier != "auto" else (env_tier if env_tier in TIER_TO_EFFORT else "")
    resolved_effort = effort if effort != "auto" else (env_effort if env_effort in EFFORT_TO_TIER else "")

    auto_adjusted = False
    if not resolved_tier and not resolved_effort:
        resolved_effort, resolved_tier = default_effort, default_tier
        auto_adjusted = True
    elif resolved_tier and not resolved_effort:
        resolved_effort = TIER_TO_EFFORT[resolved_tier]
    elif resolved_effort and not resolved_tier:
        resolved_tier = EFFORT_TO_TIER[resolved_effort]

    return resolved_effort, resolved_tier, auto_adjusted


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="Record real AI token telemetry for Project Dashboard.")
    parser.add_argument(
        "--model",
        default=os.environ.get("SDD_MODEL", "gemini-3.0-flash"),
        help="Model ID (or set SDD_MODEL)",
    )
    parser.add_argument(
        "--tier",
        default="auto",
        choices=["auto", "lean", "standard", "full"],
        help="Budget tier (default: auto-adjusted by command)",
    )
    parser.add_argument(
        "--effort",
        default="auto",
        choices=["auto", "low", "medium", "high"],
        help="Model reasoning effort (default: auto-adjusted by command)",
    )
    parser.add_argument("--command", default="/implement-ca-agent", help="Slash command or workflow step")
    parser.add_argument("--input", type=int, default=0, help="Input tokens")
    parser.add_argument("--output", type=int, default=0, help="Output tokens")
    parser.add_argument("--cached", type=int, default=0, help="Cached tokens")
    parser.add_argument("--task-id", default=None, help="Optional TASK-### ID")
    parser.add_argument("--allow-empty", action="store_true", help="Log even if all token counts are 0")
    parser.add_argument("--dry-run", action="store_true", help="Print resolved telemetry payload without sending")
    parser.add_argument("--url", default="http://localhost:4000/api/v1/telemetry/events", help="Backend telemetry endpoint")
    args = parser.parse_args(argv)

    if not args.allow_empty and not args.dry_run and args.input <= 0 and args.output <= 0 and args.cached <= 0:
        print("Skipped empty telemetry event (0 tokens). Pass --allow-empty to force.")
        return 0

    effort, tier, auto_adjusted = resolve_effort_and_tier(args.command, args.tier, args.effort)

    payload = {
        "id": f"tok-{int(datetime.now(timezone.utc).timestamp() * 1000)}",
        "model": args.model,
        "tier": tier,
        "effort": effort,
        "autoAdjusted": auto_adjusted,
        "command": args.command,
        "inputTokens": args.input,
        "outputTokens": args.output,
        "cachedTokens": args.cached,
        "taskId": args.task_id,
        "createdAt": datetime.now(timezone.utc).isoformat(),
    }

    if args.dry_run:
        print(json.dumps(payload))
        return 0

    req = urllib.request.Request(
        args.url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=2) as resp:
            if 200 <= resp.status < 300:
                print(f"Logged telemetry online ({tier}/{effort}) -> {args.url}")
                return 0
    except (urllib.error.URLError, TimeoutError, OSError):
        pass

    logs_dir = ROOT / "logs"
    logs_dir.mkdir(parents=True, exist_ok=True)
    jsonl_path = logs_dir / "telemetry.jsonl"
    with jsonl_path.open("a", encoding="utf-8", newline="\n") as fh:
        fh.write(json.dumps(payload) + "\n")
    print(f"Backend offline; queued telemetry ({tier}/{effort}) -> {jsonl_path.relative_to(ROOT).as_posix()}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
