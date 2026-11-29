#!/usr/bin/env python3
"""Log AI token telemetry to Project Dashboard (or logs/telemetry.jsonl if offline).

Usage:
    python scripts/log_telemetry.py --model gemini-3.0-flash --tier standard --command /implement-ca-agent --input 12000 --output 3400 --cached 4000
"""
from __future__ import annotations

import argparse
import json
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="Record real AI token telemetry for Project Dashboard.")
    parser.add_argument("--model", default="gemini-3.0-flash", help="Model ID")
    parser.add_argument("--tier", default="standard", choices=["lean", "standard", "full"], help="Budget tier")
    parser.add_argument("--command", default="/implement-ca-agent", help="Slash command or workflow step")
    parser.add_argument("--input", type=int, default=0, help="Input tokens")
    parser.add_argument("--output", type=int, default=0, help="Output tokens")
    parser.add_argument("--cached", type=int, default=0, help="Cached tokens")
    parser.add_argument("--task-id", default=None, help="Optional TASK-### ID")
    parser.add_argument("--url", default="http://localhost:4000/api/v1/telemetry/events", help="Backend telemetry endpoint")
    args = parser.parse_args(argv)

    payload = {
        "id": f"tok-{int(datetime.now(timezone.utc).timestamp() * 1000)}",
        "model": args.model,
        "tier": args.tier,
        "command": args.command,
        "inputTokens": args.input,
        "outputTokens": args.output,
        "cachedTokens": args.cached,
        "taskId": args.task_id,
        "createdAt": datetime.now(timezone.utc).isoformat(),
    }

    req = urllib.request.Request(
        args.url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=2) as resp:
            if 200 <= resp.status < 300:
                print(f"Logged telemetry online -> {args.url}")
                return 0
    except (urllib.error.URLError, TimeoutError, OSError):
        pass

    logs_dir = ROOT / "logs"
    logs_dir.mkdir(parents=True, exist_ok=True)
    jsonl_path = logs_dir / "telemetry.jsonl"
    with jsonl_path.open("a", encoding="utf-8", newline="\n") as fh:
        fh.write(json.dumps(payload) + "\n")
    print(f"Backend offline; queued telemetry -> {jsonl_path.relative_to(ROOT).as_posix()}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
