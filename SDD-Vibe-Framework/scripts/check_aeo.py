#!/usr/bin/env python3
"""Validate and sync AEO (Answer Engine Optimization) artifacts.

Usage:
    python SDD-Vibe-Framework/scripts/check_aeo.py --check
    python SDD-Vibe-Framework/scripts/check_aeo.py --sync-docs
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

FRAMEWORK_ROOT = Path(__file__).resolve().parent.parent
REPO_ROOT = FRAMEWORK_ROOT.parent
DOCS_DIR = REPO_ROOT / "docs"
AEO_TEMPLATES_DIR = FRAMEWORK_ROOT / ".agents" / "templates" / "aeo"

REQUIRED_TEMPLATES = (
    "llms.txt.template",
    "robots.txt.template",
    "sitemap.xml.template",
    "schema-jsonld.json.template",
)

JSON_LD_RE = re.compile(
    r'<script\s+type=["\']application/ld\+json["\']\s*>(.*?)</script>',
    re.IGNORECASE | re.DOTALL,
)


def validate_llms_txt(path: Path, errors: list[str]) -> None:
    if not path.is_file():
        errors.append(f"Missing llms.txt: {path}")
        return
    text = path.read_text(encoding="utf-8")
    if not text.lstrip().startswith("# "):
        errors.append(f"{path}: must start with an H1 '# ' heading")
    if "\n> " not in text and not text.startswith("> "):
        errors.append(f"{path}: missing blockquote '> ' summary")
    if "## " not in text:
        errors.append(f"{path}: missing '## ' section headings")


def validate_robots_txt(path: Path, errors: list[str]) -> None:
    if not path.is_file():
        errors.append(f"Missing robots.txt: {path}")
        return
    text = path.read_text(encoding="utf-8")
    if "Sitemap:" not in text:
        errors.append(f"{path}: missing 'Sitemap:' directive")


def validate_sitemap_xml(path: Path, errors: list[str]) -> None:
    if not path.is_file():
        errors.append(f"Missing sitemap.xml: {path}")
        return
    try:
        ET.fromstring(path.read_text(encoding="utf-8"))
    except ET.ParseError as exc:
        errors.append(f"{path}: invalid XML ({exc})")


def validate_html_jsonld(path: Path, errors: list[str]) -> None:
    if not path.is_file():
        errors.append(f"Missing HTML showcase: {path}")
        return
    text = path.read_text(encoding="utf-8")
    matches = JSON_LD_RE.findall(text)
    if not matches:
        errors.append(f"{path}: missing <script type=\"application/ld+json\"> block")
        return
    for idx, raw in enumerate(matches, start=1):
        try:
            json.loads(raw)
        except json.JSONDecodeError as exc:
            errors.append(f"{path}: invalid JSON-LD block #{idx} ({exc})")


def validate_templates(errors: list[str]) -> None:
    for name in REQUIRED_TEMPLATES:
        tpl = AEO_TEMPLATES_DIR / name
        if not tpl.is_file():
            errors.append(f"Missing AEO template: {tpl}")
            continue
        if name.endswith(".json.template"):
            try:
                json.loads(tpl.read_text(encoding="utf-8"))
            except json.JSONDecodeError as exc:
                errors.append(f"{tpl}: invalid JSON template ({exc})")
        elif name.endswith(".xml.template"):
            try:
                ET.fromstring(tpl.read_text(encoding="utf-8"))
            except ET.ParseError as exc:
                errors.append(f"{tpl}: invalid XML template ({exc})")


def sync_docs() -> None:
    DOCS_DIR.mkdir(parents=True, exist_ok=True)
    for fname in ("llms.txt", "llms-full.txt"):
        src = REPO_ROOT / fname
        dst = DOCS_DIR / fname
        if src.is_file():
            shutil.copyfile(src, dst)


def run_check() -> int:
    errors: list[str] = []
    validate_templates(errors)

    # Validate repository-level AEO artifacts when running in the parent repo
    if (REPO_ROOT / "README.md").is_file() and DOCS_DIR.is_dir():
        validate_llms_txt(REPO_ROOT / "llms.txt", errors)
        validate_llms_txt(DOCS_DIR / "llms.txt", errors)
        if not (REPO_ROOT / "llms-full.txt").is_file():
            errors.append(f"Missing {REPO_ROOT / 'llms-full.txt'}")
        if not (DOCS_DIR / "llms-full.txt").is_file():
            errors.append(f"Missing {DOCS_DIR / 'llms-full.txt'}")
        validate_robots_txt(DOCS_DIR / "robots.txt", errors)
        validate_sitemap_xml(DOCS_DIR / "sitemap.xml", errors)
        validate_html_jsonld(DOCS_DIR / "index.html", errors)

    if errors:
        for err in errors:
            print(f"ERROR: {err}", file=sys.stderr)
        return 1

    print("check_aeo: OK - 0 error(s)")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate and sync SDD-Vibe AEO artifacts.")
    parser.add_argument("--check", action="store_true", help="Validate AEO artifacts and templates")
    parser.add_argument("--sync-docs", action="store_true", help="Copy root llms*.txt into docs/")
    args = parser.parse_args()

    if args.sync_docs:
        sync_docs()
    if args.check or not args.sync_docs:
        return run_check()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
