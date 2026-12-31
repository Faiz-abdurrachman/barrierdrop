from __future__ import annotations

import json
import math
from pathlib import Path

from barrierdrop_etl.compliance import SVG_PATH_ALLOWLIST_RE
from barrierdrop_etl.domain import load_all_domain, svg_to_world, world_to_svg

REPO_ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = REPO_ROOT / "web" / "public" / "data"


def test_all_13_maps_present_with_isotropic_world_svg_roundtrip() -> None:
    zones, _, _ = load_all_domain()
    maps = zones["maps"]
    assert len(maps) == 13
    for expected in (
        "abyss", "ascent", "bind", "breeze", "corrode", "fracture",
        "haven", "icebox", "lotus", "pearl", "split", "summit", "sunset",
    ):
        assert expected in maps
        mcfg = maps[expected]
        for sk, sdata in mcfg["sites"].items():
            wx, wy = float(sdata["world_x"]), float(sdata["world_y"])
            sx, sy = world_to_svg(wx, wy, mcfg)
            assert 0.0 <= sx <= 1000.0, f"{expected} Site {sk} sx={sx} out of bounds"
            assert 0.0 <= sy <= 1000.0, f"{expected} Site {sk} sy={sy} out of bounds"
            rwx, rwy = svg_to_world(sx, sy, mcfg)
            rsx, rsy = world_to_svg(rwx, rwy, mcfg)
            assert math.hypot(rsx - sx, rsy - sy) < 0.1


def test_generated_cad_maps_site_centroids_and_path_safety() -> None:
    audit_path = DATA_DIR / "audit_metrics.json"
    if not audit_path.exists():
        return
    audit = json.loads(audit_path.read_text(encoding="utf-8"))
    cad_rows = audit["cad_verification"]
    assert len(cad_rows) == 13
    zones, _, _ = load_all_domain()
    for row in cad_rows:
        mcfg = zones["maps"][row["map_name"]]
        site_pts = [(float(s["world_x"]), float(s["world_y"])) for s in mcfg["sites"].values()]
        inter_dists_m = [
            math.hypot(a[0] - b[0], a[1] - b[1]) / 100.0
            for i, a in enumerate(site_pts)
            for b in site_pts[i + 1 :]
        ]
        min_inter_m = min(inter_dists_m) if inter_dists_m else 50.0
        assert row["max_centroid_error_m"] <= 22.0, f"{row['map_name']} centroid drift {row['max_centroid_error_m']}m"
        assert row["max_centroid_error_m"] < 0.35 * min_inter_m, (
            f"{row['map_name']} risk of site swap: {row['max_centroid_error_m']}m vs min inter-site {min_inter_m:.1f}m"
        )
    # Verify all generated map JSON SVG paths pass allowlist
    for mp in (DATA_DIR / "maps").glob("*.json"):
        payload = json.loads(mp.read_text(encoding="utf-8"))
        for key in ("floor_paths", "pillar_paths", "corridor_paths", "barrier_paths"):
            for d_str in payload.get(key) or []:
                assert SVG_PATH_ALLOWLIST_RE.match(d_str)
