from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from barrierdrop_etl.compliance import (
    BANNED_JSON_KEYS,
    check_git_history_objects,
    check_git_tracked_files,
    scan_json_for_banned_keys,
    verify_public_data_dir,
)

REPO_ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = REPO_ROOT / "web" / "public" / "data"


def test_no_raw_grid_files_in_git_tree_or_history() -> None:
    assert check_git_tracked_files(REPO_ROOT) == []
    assert check_git_history_objects(REPO_ROOT) == []


def test_public_data_anti_reconstruction_and_budget() -> None:
    violations, stats = verify_public_data_dir(DATA_DIR)
    assert violations == [], f"GRID license/schema violations: {violations[:10]}"
    if DATA_DIR.exists() and stats["files"] > 0:
        assert stats["gzip_bytes"] <= 524_288
        manifest = json.loads((DATA_DIR / "manifest.json").read_text(encoding="utf-8"))
        assert manifest["corpus_summary"]["maps_total"] == 13
        # Ensure Summit (n=3) is explicitly marked hard_refused_map
        summit_rows = [m for m in manifest["maps"] if m["map_name"] == "summit"]
        assert len(summit_rows) == 1
        assert summit_rows[0]["hard_refused_map"] is True
        assert summit_rows[0]["observed_corridors_only"] is True


def test_banned_key_scanner_catches_raw_leaks() -> None:
    bad_sample = {"team": "X", "maps": {"haven": {"early_casts_0_20s": [{"clock_sec": 4.2, "in_grid": True}]}}}
    hits = scan_json_for_banned_keys(bad_sample)
    assert any("early_casts_0_20s" in h for h in hits)
    assert any("clock_sec" in h for h in hits)
    assert any("in_grid" in h for h in hits)
    assert len(BANNED_JSON_KEYS) >= 25


def test_zero_hardcoded_stats_and_csp_guard_script() -> None:
    script = REPO_ROOT / "scripts" / "check_no_hardcoded_stats.py"
    proc = subprocess.run([sys.executable, str(script)], capture_output=True, text=True, check=False)
    assert proc.returncode == 0, proc.stdout + proc.stderr
