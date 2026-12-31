#!/usr/bin/env python3
"""CI guard ensuring ZERO Day-1 83-series probe constants are hardcoded in web/src/."""
from __future__ import annotations

import pathlib
import sys

REPO_ROOT = pathlib.Path(__file__).resolve().parents[1]
WEB_SRC = REPO_ROOT / "web" / "src"

BANNED_LITERALS = (
    "79.5%",
    "88.6%",
    "94.2%",
    "71.2%",
    "63.6%",
    "0.0033",
    "1,307",
    "4,347",
    "73.0%",
    "50.1%",
    "30.7%",
    "111 hidden",
)

BANNED_SECURITY_PATTERNS = (
    ".innerHTML",
    "dangerouslySetInnerHTML",
    "DOMParser",
    "style={{",
)


def main() -> int:
    if not WEB_SRC.exists():
        print("INFO: web/src/ not yet created; skipping check.")
        return 0
    violations: list[str] = []
    for p in sorted(WEB_SRC.rglob("*")):
        if not p.is_file() or p.suffix not in (".ts", ".tsx", ".js", ".jsx", ".css"):
            continue
        text = p.read_text(encoding="utf-8")
        rel = p.relative_to(REPO_ROOT)
        for lit in BANNED_LITERALS:
            if lit in text:
                violations.append(f"Hardcoded Day-1 stat literal '{lit}' found in {rel}")
        for pat in BANNED_SECURITY_PATTERNS:
            if pat in text:
                violations.append(f"Banned security/CSP pattern '{pat}' found in {rel}")
    if violations:
        for v in violations:
            print("FAIL:", v)
        return 1
    print("PASS: 0 hardcoded Day-1 stat literals and 0 banned security/CSP patterns in web/src/.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
