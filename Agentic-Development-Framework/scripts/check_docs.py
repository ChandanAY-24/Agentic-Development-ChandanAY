#!/usr/bin/env python3
"""Documentation and feature-specification conformance checks.

Usage:  python scripts/check_docs.py        (run from anywhere; exits 1 on any error)

Checks (standard library only):
  1. docs/*.md follow the governed pattern (header block, Purpose, Agent read trigger,
     Evidence and change control, framework closing section).
  2. docs/INDEX.md registers every docs/*.md and every registry link resolves.
  3. Relative markdown links in the package resolve (code blocks are ignored).
  4. No repository-level specs/ directory exists.
  5. Feature specs in docs/features/ use the canonical header, lifecycle status, ID scheme,
     Given/When/Then acceptance criteria and AC -> TEST mapping (see docs/features/README.md).
  6. SDD only: docs/spec.md indexes every feature.
  7. No control characters in text files.
  8. Agent commands and skills carry valid YAML frontmatter.
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
AGENTS_DIR = DOCS / "agents"
FRAMEWORK = "Agentic-Development"
CLOSING = "## Agentic-Development enforcement"
STATUSES = ["PROTOTYPE", "DRAFT", "IN REVIEW", "APPROVED", "SUPERSEDED", "DEPRECATED"]
EXEMPT_PATTERN = {"INDEX.md", "CHANGELOG.md", "guideline-CHANGELOG.md"}
NON_AGENT = {"README.md", "AGENT-TEMPLATE.md"}
TEXT_EXT = {".md", ".mdc", ".txt", ".json", ".yml", ".yaml", ".js", ".html", ".css", ".py", ".sh", ".bat", ".toml"}

errors: list[str] = []
warnings: list[str] = []


def err(msg: str) -> None:
    errors.append(msg)


def rel(p: Path) -> str:
    return p.relative_to(ROOT).as_posix()


def read(p: Path) -> str:
    return p.read_text(encoding="utf-8").replace("\r\n", "\n")


def strip_code(text: str) -> str:
    """Remove fenced code blocks, inline code and HTML comments (keeps line count)."""
    out, fence = [], False
    for line in text.split("\n"):
        if re.match(r"^\s*(```|~~~)", line):
            fence = not fence
            out.append("")
            continue
        out.append("" if fence else re.sub(r"`[^`]*`", "", line))
    return re.sub(r"<!--.*?-->", lambda m: "\n" * m.group(0).count("\n"), "\n".join(out), flags=re.S)


def package_files() -> list[Path]:
    try:
        out = subprocess.run(
            ["git", "ls-files", "--cached", "--others", "--exclude-standard", "-z", "--", "."],
            cwd=ROOT, capture_output=True, check=True,
        ).stdout.decode("utf-8")
        return [ROOT / f for f in filter(None, out.split("\0")) if (ROOT / f).is_file()]
    except (subprocess.CalledProcessError, FileNotFoundError):
        skip = {".git", "__pycache__", "node_modules", ".venv", "dist", "build"}
        return sorted(p for p in ROOT.rglob("*") if p.is_file() and not any(part in skip for part in p.parts))


# 1. Governed document pattern -------------------------------------------------------------
def check_doc_pattern() -> None:
    for p in sorted(DOCS.glob("*.md")):
        if p.name in EXEMPT_PATTERN:
            continue
        t = read(p)
        name = rel(p)
        if not t.startswith("# "):
            err(f"{name}: first line must be an H1 title")
        for field in ("Document class", "Framework", "Guideline baseline", "Status"):
            if not re.search(rf"^> \*\*{field}:\*\*", t, re.M):
                err(f"{name}: missing header field '> **{field}:**'")
        m = re.search(r"^> \*\*Framework:\*\*\s*(.+?)\s*$", t, re.M)
        if m and m.group(1) != FRAMEWORK:
            err(f"{name}: Framework is '{m.group(1)}', expected '{FRAMEWORK}'")
        if not re.search(r"^## (\d+\.\s+)?Purpose\s*$", t, re.M):
            err(f"{name}: missing '## Purpose' section")
        if "## Agent read trigger" not in t:
            err(f"{name}: missing '## Agent read trigger' section")
        if p.name != "ide-compatibility.md" and "## Evidence and change control" not in t:
            err(f"{name}: missing '## Evidence and change control' section")
        if CLOSING not in t:
            err(f"{name}: missing closing section '{CLOSING}'")


# 2. INDEX registry -------------------------------------------------------------------------
def check_index() -> None:
    index = DOCS / "INDEX.md"
    t = read(index)
    linked = set(re.findall(r"\]\(([^)#\s]+\.md)\)", t))
    for target in linked:
        if not (DOCS / target).exists():
            err(f"docs/INDEX.md: registry link '{target}' does not exist")
    for p in DOCS.glob("*.md"):
        if p.name != "INDEX.md" and p.name not in linked:
            err(f"docs/INDEX.md: '{p.name}' is not registered")


# 3. Relative links ---------------------------------------------------------------------------
LINK = re.compile(r"\[[^\]]*\]\(([^)\s]+)\)")


def check_links(files: list[Path]) -> None:
    for p in files:
        if p.suffix != ".md":
            continue
        for target in LINK.findall(strip_code(read(p))):
            if re.match(r"^(https?:|mailto:|#|/)", target) or "[" in target or "TBD" in target:
                continue
            path = target.split("#", 1)[0]
            if path and not (p.parent / path).exists():
                err(f"{rel(p)}: broken link '{target}'")


# 4. specs/ directory -------------------------------------------------------------------------
def check_no_specs_dir() -> None:
    if (ROOT / "specs").exists():
        err("specs/: repository-level specs/ directory is not permitted; use docs/agents/")


# 5. Agent specifications ---------------------------------------------------------------------
def header_value(text: str, field: str) -> str | None:
    m = re.search(rf"^\|\s*{re.escape(field)}\s*\|\s*(.+?)\s*\|\s*$", text, re.M)
    return m.group(1) if m else None


AGENT_DIR_RE = re.compile(r"^(\d{3})-[a-z0-9]+(?:-[a-z0-9]+)*$")
AGENT_FLAT_RE = re.compile(r"^(\d{3})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$")
DOMAIN_DIR_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


def _collect_modular_agent(agent_dir: Path, num: str, found: list[tuple[str, Path, list[Path]]]) -> None:
    parts = [agent_dir / "agent.md", agent_dir / "evals.md", agent_dir / "safety.md"]
    for part in parts:
        if not part.exists():
            err(f"{rel(agent_dir)}: modular agent spec is missing {part.name}")
    found.append((num, agent_dir / "agent.md", [x for x in parts if x.exists()]))


def agents() -> list[tuple[str, Path, list[Path]]]:
    """Return (number, header_file, all_files) for each agent spec."""
    found: list[tuple[str, Path, list[Path]]] = []
    for p in sorted(AGENTS_DIR.iterdir()) if AGENTS_DIR.exists() else []:
        if p.name in NON_AGENT or p.name.startswith("."):
            continue
        if p.is_file():
            m = AGENT_FLAT_RE.match(p.name)
            if not m:
                err(f"{rel(p)}: flat agent spec must be 'NNN-kebab-name.md'")
                continue
            found.append((m.group(1), p, [p]))
        elif p.is_dir():
            m = AGENT_DIR_RE.match(p.name)
            if m:
                _collect_modular_agent(p, m.group(1), found)
            elif DOMAIN_DIR_RE.match(p.name):
                sub_agents = [c for c in sorted(p.iterdir()) if not c.name.startswith(".")]
                if not sub_agents:
                    err(f"{rel(p)}: domain folder must contain at least one 'NNN-kebab-name/' agent spec")
                    continue
                for child in sub_agents:
                    cm = AGENT_DIR_RE.match(child.name) if child.is_dir() else None
                    if not cm:
                        err(f"{rel(child)}: agent inside domain folder must be 'NNN-kebab-name/'")
                        continue
                    _collect_modular_agent(child, cm.group(1), found)
            else:
                err(f"{rel(p)}: must be 'NNN-kebab-name/' (agent) or 'kebab-name/' (domain folder)")
    return found


def check_features() -> list[str]:
    ids = []
    seen_numbers = set()
    for num, header_file, files in agents():
        if num in seen_numbers:
            err(f"docs/agents: agent number {num} is used more than once")
        seen_numbers.add(num)
        aid = f"AGENT-{num}"
        ids.append(aid)
        if not header_file.exists():
            continue
        h = read(header_file)
        name = rel(header_file)
        if header_value(h, "Agent ID") != aid:
            err(f"{name}: header 'Agent ID' must be {aid}")
        version = header_value(h, "Spec version") or ""
        if not re.match(r"^\d+\.\d+\.\d+$", version):
            err(f"{name}: 'Spec version' must be semantic (x.y.z), got '{version}'")
        status = header_value(h, "Status") or ""
        if not any(status.startswith(s) for s in STATUSES):
            err(f"{name}: 'Status' must start with one of {STATUSES}, got '{status}'")
        if status.startswith("APPROVED"):
            ref = header_value(h, "Approval reference") or ""
            if not ref or ref.lower().startswith(("pending", "[", "tbd")):
                err(f"{name}: APPROVED agent spec requires an 'Approval reference'")
        for field in ("Product capability", "PRD requirements"):
            if not header_value(h, field):
                err(f"{name}: missing header field '{field}'")

        body = "\n".join(strip_code(read(f)) for f in files)
        for kind in ("EVAL", "TEST"):
            for bad in re.findall(rf"\b{kind}-AGENT(\d{{3}})-\d{{2}}\b", body):
                if bad != num:
                    err(f"{name}: {kind}-AGENT{bad}-.. belongs to another agent")
        eval_defs = re.findall(rf"^#{{2,6}}\s+(EVAL-AGENT{num}-\d{{2}})\b", body, re.M)
        if not eval_defs and not status.startswith("PROTOTYPE"):
            err(f"{name}: no eval criteria headings '### EVAL-AGENT{num}-NN: ...'")
        if len(eval_defs) != len(set(eval_defs)):
            err(f"{name}: duplicate eval criterion IDs")
        for ev in eval_defs:
            block = body.split(ev, 1)[1].split("\n#", 1)[0]
            for kw in ("Given", "When", "Then"):
                if f"**{kw}**" not in block:
                    err(f"{name}: {ev} is missing '**{kw}**'")
            mapped = re.search(rf"^\|\s*{ev}\s*\|\s*TEST-AGENT{num}-\d{{2}}\s*\|", body, re.M)
            if not mapped and not status.startswith(("PROTOTYPE", "DRAFT")):
                err(f"{name}: {ev} has no TEST mapping in the eval verification table")
    return ids


# 6. SDD-Vibe spec index ----------------------------------------------------------------------
def check_spec_index(ids: list[str]) -> None:
    t = read(DOCS / "spec.md")
    for fid in ids:
        if not re.search(rf"^\|\s*{fid}\s*\|", t, re.M):
            err(f"docs/spec.md: feature {fid} is not listed in the catalog table")


# 7. Control characters -----------------------------------------------------------------------
def check_control_chars(files: list[Path]) -> None:
    bad = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f]")
    for p in files:
        if p.suffix not in TEXT_EXT or p.name.endswith(".min.js"):
            continue
        for n, line in enumerate(read(p).split("\n"), 1):
            if bad.search(line):
                err(f"{rel(p)}:{n}: control character found")


# 8. Commands and skills frontmatter -----------------------------------------------------------
def frontmatter(text: str) -> dict[str, str] | None:
    if not text.startswith("---\n"):
        return None
    end = text.find("\n---\n", 4)
    if end < 0:
        return None
    data = {}
    for line in text[4:end].split("\n"):
        if ":" in line:
            k, v = line.split(":", 1)
            data[k.strip()] = v.strip().strip('"')
    return data


def check_agents() -> None:
    cdir = ROOT / ".agents" / "commands"
    wdir = ROOT / ".agents" / "workflows"
    for p in sorted(cdir.glob("*.md")):
        if p.name == "README.md":
            continue
        if not p.name.endswith("-ca-agent.md"):
            err(f"{rel(p)}: command files must end with '-ca-agent.md'")
        fm = frontmatter(read(p))
        if not fm or not fm.get("description"):
            err(f"{rel(p)}: missing YAML frontmatter with 'description'")
        wf = wdir / p.name
        if not wf.exists():
            err(f"{rel(wf)}: missing Antigravity workflow mirror (run: python scripts/sync_ide_adapters.py)")
        else:
            wfm = frontmatter(read(wf))
            if not wfm or not wfm.get("description"):
                err(f"{rel(wf)}: missing YAML frontmatter with 'description'")
    hooks_json = ROOT / ".agents" / "hooks.json"
    if not hooks_json.exists():
        err(".agents/hooks.json: missing executable hook configuration")
    else:
        try:
            json.loads(read(hooks_json))
        except json.JSONDecodeError as exc:
            err(f".agents/hooks.json: invalid JSON ({exc})")
    for d in sorted((ROOT / ".agents" / "skills").iterdir()):
        if not d.is_dir():
            continue
        skill = d / "SKILL.md"
        if not skill.exists():
            err(f"{rel(d)}: missing SKILL.md")
            continue
        fm = frontmatter(read(skill))
        if not fm or fm.get("name") != d.name or not fm.get("description"):
            err(f"{rel(skill)}: frontmatter must contain name: {d.name} and a description")


# 9. Skill trigger registry & command-to-skill references -------------------------------------
def check_skill_triggers() -> None:
    registry_path = ROOT / ".agents" / "skills" / "skill-triggers.json"
    if not registry_path.exists():
        err(".agents/skills/skill-triggers.json: missing canonical skill trigger registry")
        return
    try:
        data = json.loads(read(registry_path))
    except json.JSONDecodeError as exc:
        err(f".agents/skills/skill-triggers.json: invalid JSON ({exc})")
        return

    skills_cfg = data.get("skills")
    if not isinstance(skills_cfg, dict):
        err(".agents/skills/skill-triggers.json: 'skills' must be an object")
        return

    skill_dirs = {d.name for d in (ROOT / ".agents" / "skills").iterdir() if d.is_dir()}
    for dname in sorted(skill_dirs - set(skills_cfg.keys())):
        err(f".agents/skills/{dname}: skill is not registered in skill-triggers.json")

    cmd_dir = ROOT / ".agents" / "commands"
    for sname, cfg in sorted(skills_cfg.items()):
        if not (ROOT / ".agents" / "skills" / sname / "SKILL.md").exists():
            err(f".agents/skills/skill-triggers.json: skill '{sname}' has no SKILL.md")
        for cmd in cfg.get("commands", []):
            cmd_name = cmd.lstrip("/")
            if not (cmd_dir / f"{cmd_name}.md").exists():
                err(f".agents/skills/skill-triggers.json: command '{cmd}' for '{sname}' does not exist")

    for cmd_file in sorted(cmd_dir.glob("*-ca-agent.md")):
        content = read(cmd_file)
        for ref_skill in re.findall(r"\.agents/skills/([a-z0-9-]+)(?:/SKILL\.md)?", content):
            if not (ROOT / ".agents" / "skills" / ref_skill / "SKILL.md").exists():
                err(f"{rel(cmd_file)}: referenced skill '{ref_skill}' does not exist")

    team_map = data.get("team_mapping", {})
    for tid in [f"team-{i}" for i in range(1, 15)]:
        if tid not in team_map:
            err(f".agents/skills/skill-triggers.json: missing '{tid}' in team_mapping")
            continue
        tcfg = team_map[tid]
        tcmd = tcfg.get("command", "").lstrip("/")
        if not (cmd_dir / f"{tcmd}.md").exists():
            err(f".agents/skills/skill-triggers.json: team '{tid}' command '{tcfg.get('command')}' missing")
        for pcmd in tcfg.get("paired_commands", []):
            if not (cmd_dir / f"{pcmd.lstrip('/')}.md").exists():
                err(f".agents/skills/skill-triggers.json: team '{tid}' paired command '{pcmd}' missing")
        pb = tcfg.get("playbook", "")
        if not pb or not (ROOT / pb).exists():
            err(f".agents/skills/skill-triggers.json: team '{tid}' playbook '{pb}' missing")
        gref = tcfg.get("best_git_ref", {})
        if not str(gref.get("url", "")).startswith("https://github.com/"):
            err(f".agents/skills/skill-triggers.json: team '{tid}' best_git_ref.url must be a https://github.com/ URL")

    for cmd, ccfg in data.get("command_team_map", {}).items():
        if not (cmd_dir / f"{cmd.lstrip('/')}.md").exists():
            err(f".agents/skills/skill-triggers.json: command_team_map '{cmd}' does not exist")
        pb = ccfg.get("playbook", "")
        if not pb or not (ROOT / pb).exists():
            err(f".agents/skills/skill-triggers.json: command_team_map '{cmd}' playbook '{pb}' missing")
        gref = ccfg.get("best_git_ref", {})
        if not str(gref.get("url", "")).startswith("https://github.com/"):
            err(f".agents/skills/skill-triggers.json: command_team_map '{cmd}' best_git_ref.url must be a https://github.com/ URL")


def main() -> int:
    files = package_files()
    check_doc_pattern()
    check_index()
    check_links(files)
    check_no_specs_dir()
    ids = check_features()
    check_spec_index(ids)
    check_control_chars(files)
    check_agents()
    check_skill_triggers()
    for w in warnings:
        print(f"WARN  {w}")
    for e in errors:
        print(f"ERROR {e}")
    status = "FAILED" if errors else "OK"
    print(f"check_docs [Agentic-Development]: {status} - {len(errors)} error(s), {len(warnings)} warning(s), {len(ids)} agent(s)")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
