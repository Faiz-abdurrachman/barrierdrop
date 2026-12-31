from __future__ import annotations

import gzip
import json
import re
import subprocess
from pathlib import Path
from typing import Any

FORBIDDEN_EXTENSIONS = (
    ".zst",
    ".jsonl",
    ".parquet",
    ".sqlite",
    ".sqlite3",
    ".duckdb",
    ".db",
)

FORBIDDEN_PATH_PREFIXES = (
    "meta/",
    "val/",
    "val-ability-supplements/",
    "lol/",
    "stl-hackathon-2026-grid-starter/",
)

# 25 hard-banned keys enforcing LICENSE.md §1 & §4(b) anti-reconstruction
BANNED_JSON_KEYS = frozenset({
    "frame_before",
    "frame_after",
    "interpolated",
    "seriesState",
    "events",
    "grid_event_id",
    "in_grid",
    "occurred_at",
    "occurredAt",
    "sequenceNumber",
    "early_casts_0_20s",
    "cast_sequence",
    "kill_sequence",
    "raw_casts",
    "loadouts",
    "weapons_full",
    "position_cm",
    "velocity_cm",
    "view_vec",
    "clock_sec",
    "offset_ms",
    "def_networth",
    "atk_networth",
    "score_before",
    "plant_dist_from_anchor_m",
})

SVG_PATH_ALLOWLIST_RE = re.compile(r"^[MLHVZ0-9.,\s-]+$", re.IGNORECASE)

MAX_VOD_ROUNDS_PER_MAP = 5
MAX_TOTAL_GZIP_BYTES = 524_288  # 512 KB strict ceiling (< 500 KB target)


def scan_json_for_banned_keys(obj: Any, path: str = "$") -> list[str]:
    violations: list[str] = []
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k in BANNED_JSON_KEYS:
                violations.append(f"{path}.{k}")
            violations.extend(scan_json_for_banned_keys(v, f"{path}.{k}"))
    elif isinstance(obj, list):
        for idx, item in enumerate(obj):
            violations.extend(scan_json_for_banned_keys(item, f"{path}[{idx}]"))
    return violations


def check_git_tracked_files(repo_root: Path) -> list[str]:
    violations: list[str] = []
    proc = subprocess.run(
        ["git", "-C", str(repo_root), "ls-files"],
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0:
        return violations
    for rel in proc.stdout.splitlines():
        low = rel.lower()
        if any(low.endswith(ext) for ext in FORBIDDEN_EXTENSIONS):
            violations.append(f"Forbidden extension tracked in git: {rel}")
        if any(low.startswith(pref) for pref in FORBIDDEN_PATH_PREFIXES):
            violations.append(f"Forbidden GRID directory tracked in git: {rel}")
    return violations


def check_git_history_objects(repo_root: Path) -> list[str]:
    violations: list[str] = []
    proc = subprocess.run(
        ["git", "-C", str(repo_root), "rev-list", "--all", "--objects"],
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0:
        return violations
    for line in proc.stdout.splitlines():
        parts = line.split(" ", 1)
        if len(parts) != 2:
            continue
        rel = parts[1].strip()
        low = rel.lower()
        if any(low.endswith(ext) for ext in FORBIDDEN_EXTENSIONS):
            violations.append(f"Forbidden extension in git history: {rel}")
        if any(low.startswith(pref) for pref in FORBIDDEN_PATH_PREFIXES):
            violations.append(f"Forbidden GRID directory in git history: {rel}")
    return violations


def verify_public_data_dir(data_dir: Path) -> tuple[list[str], dict[str, int]]:
    violations: list[str] = []
    stats = {"files": 0, "raw_bytes": 0, "gzip_bytes": 0, "team_files": 0, "map_files": 0}
    if not data_dir.exists():
        return (violations, stats)

    for p in sorted(data_dir.rglob("*")):
        if not p.is_file():
            continue
        low = p.name.lower()
        if any(low.endswith(ext) for ext in FORBIDDEN_EXTENSIONS) or low.endswith(".csv"):
            violations.append(f"Forbidden file in public data dir: {p}")
            continue
        raw = p.read_bytes()
        gz = gzip.compress(raw, compresslevel=9)
        stats["files"] += 1
        stats["raw_bytes"] += len(raw)
        stats["gzip_bytes"] += len(gz)

        if p.suffix == ".json":
            try:
                payload = json.loads(raw.decode("utf-8"))
            except (UnicodeDecodeError, json.JSONDecodeError) as exc:
                violations.append(f"Invalid JSON {p}: {exc}")
                continue
            for bad in scan_json_for_banned_keys(payload):
                violations.append(f"Banned key in {p.relative_to(data_dir)}: {bad}")

            if p.parent.name == "teams":
                stats["team_files"] += 1
                maps_dict = payload.get("maps") or {}
                for mname, mdata in maps_dict.items():
                    vods = mdata.get("key_vod_rounds") or []
                    if len(vods) > MAX_VOD_ROUNDS_PER_MAP:
                        violations.append(
                            f"{p.name}:{mname} has {len(vods)} VOD rounds (> {MAX_VOD_ROUNDS_PER_MAP})"
                        )
                    for idx, vr in enumerate(vods):
                        for k, v in vr.items():
                            if isinstance(v, (list, dict)):
                                violations.append(
                                    f"Nested structure in KeyVodRound {p.name}:{mname}[{idx}].{k}"
                                )
            elif p.parent.name == "maps":
                stats["map_files"] += 1
                for list_key in ("floor_paths", "pillar_paths", "barrier_paths", "corridor_paths"):
                    for d_str in payload.get(list_key) or []:
                        if not SVG_PATH_ALLOWLIST_RE.match(d_str):
                            violations.append(f"Unsafe SVG path string in {p.name}.{list_key}: {d_str[:40]}")
                for sh in payload.get("site_hulls") or []:
                    d_str = sh.get("d") or ""
                    if d_str and not SVG_PATH_ALLOWLIST_RE.match(d_str):
                        violations.append(f"Unsafe SVG site hull path in {p.name}: {d_str[:40]}")

    if stats["gzip_bytes"] > MAX_TOTAL_GZIP_BYTES:
        violations.append(
            f"Total public data gzipped {stats['gzip_bytes']} B exceeds ceiling {MAX_TOTAL_GZIP_BYTES} B"
        )
    return (violations, stats)
