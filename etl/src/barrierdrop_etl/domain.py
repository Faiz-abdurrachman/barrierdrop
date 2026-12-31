from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any

DOMAIN_DIR = Path(__file__).resolve().parents[2] / "domain"


def load_domain_json(name: str) -> dict[str, Any]:
    path = DOMAIN_DIR / name
    with path.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def load_all_domain() -> tuple[dict[str, Any], dict[str, Any], dict[str, Any]]:
    return (
        load_domain_json("zones.json"),
        load_domain_json("economy.json"),
        load_domain_json("agents.json"),
    )


def world_to_svg(world_x: float, world_y: float, map_cfg: dict[str, Any]) -> tuple[float, float]:
    """Convert VALORANT Unreal-Engine world (x, y) cm to 1000x1000 minimap SVG coordinates.

    VALORANT minimaps transpose world axes:
      norm_x = world_y * x_multiplier + x_scalar_to_add
      norm_y = world_x * y_multiplier + y_scalar_to_add
    """
    norm_x = world_y * float(map_cfg["x_multiplier"]) + float(map_cfg["x_scalar_to_add"])
    norm_y = world_x * float(map_cfg["y_multiplier"]) + float(map_cfg["y_scalar_to_add"])
    return (round(norm_x * 1000.0, 2), round(norm_y * 1000.0, 2))


def svg_to_world(svg_x: float, svg_y: float, map_cfg: dict[str, Any]) -> tuple[float, float]:
    """Exact inverse of world_to_svg for unit-test parity (< 0.1 px error)."""
    norm_x = svg_x / 1000.0
    norm_y = svg_y / 1000.0
    world_y = (norm_x - float(map_cfg["x_scalar_to_add"])) / float(map_cfg["x_multiplier"])
    world_x = (norm_y - float(map_cfg["y_scalar_to_add"])) / float(map_cfg["y_multiplier"])
    return (world_x, world_y)


def world_vec_to_svg_vec(vx: float, vy: float, map_cfg: dict[str, Any]) -> tuple[float, float]:
    """Transform a 2D world direction vector (vx, vy) into normalized SVG 2D direction."""
    sx = vy * float(map_cfg["x_multiplier"])
    sy = vx * float(map_cfg["y_multiplier"])
    mag = math.hypot(sx, sy)
    if mag < 1e-12:
        return (0.0, 0.0)
    return (sx / mag, sy / mag)


def nearest_site(world_x: float, world_y: float, map_cfg: dict[str, Any]) -> tuple[str, float]:
    """Return (site_key 'A'|'B'|'C', distance_cm) to nearest grounded valorant-api site centroid."""
    best_site = "A"
    best_dist = float("inf")
    for sk, sdata in map_cfg["sites"].items():
        d = math.hypot(world_x - float(sdata["world_x"]), world_y - float(sdata["world_y"]))
        if d < best_dist:
            best_dist = d
            best_site = sk
    return (best_site, best_dist)


def nearest_neutral_sector(world_x: float, world_y: float, map_cfg: dict[str, Any]) -> str:
    """Return neutral geometric label ('Site A', 'Mid', 'Def Spawn', 'A-Approach', etc.)."""
    best_label = "Mid"
    best_dist = float("inf")
    for sec in map_cfg["neutral_sectors"]:
        d = math.hypot(world_x - float(sec["world_x"]), world_y - float(sec["world_y"]))
        if d < best_dist:
            best_dist = d
            best_label = str(sec["label"])
    # If far from site centroid (> 22m) and nearest sector is a site, label as Approach
    if best_label.startswith("Site ") and best_dist > 2200.0:
        site_letter = best_label.split()[-1]
        return f"{site_letter}-Approach"
    return best_label


def networth_band_label(nw: float, economy: dict[str, Any]) -> str:
    for band in economy["networth_bands"]:
        if band["min_inclusive"] <= nw < band["max_exclusive"]:
            return str(band["label"])
    return "$35k+"


def classify_film_tier(
    valid_games: int,
    def_fb_rounds: int,
    map_corpus_games: int,
    economy: dict[str, Any],
) -> str:
    """Canonical 4-tier Film & Refusal gate (Gate-2 locked).

    Returns one of: 'ZERO_FILM', 'REFUSED', 'LOW_FILM', 'MEDIUM_FILM', 'HIGH_FILM'.
    """
    ft = economy["film_tiers"]
    if map_corpus_games < int(ft["map_hard_refusal_min_games"]):
        return "REFUSED"
    if valid_games == 0:
        return "ZERO_FILM"
    if valid_games <= 1 or def_fb_rounds < int(ft["low_min_def_fb_rounds"]):
        return "REFUSED"
    if valid_games >= int(ft["high_min_games"]) and def_fb_rounds >= int(ft["high_min_def_fb_rounds"]):
        return "HIGH_FILM"
    if (
        (int(ft["medium_min_games"]) <= valid_games < int(ft["high_min_games"]) and def_fb_rounds >= int(ft["medium_min_def_fb_rounds"]))
        or (valid_games >= int(ft["high_min_games"]) and int(ft["medium_min_def_fb_rounds"]) <= def_fb_rounds < int(ft["high_min_def_fb_rounds"]))
    ):
        return "MEDIUM_FILM"
    return "LOW_FILM"


def wilson_ci(successes: int, total: int, z: float = 1.959963984540054) -> tuple[float, float]:
    """Return 95% Wilson score confidence interval as (low_pct, high_pct) in [0, 100]."""
    if total <= 0:
        return (0.0, 0.0)
    p = successes / total
    denom = 1.0 + (z * z) / total
    center = (p + (z * z) / (2.0 * total)) / denom
    half = (z / denom) * math.sqrt((p * (1.0 - p) + (z * z) / (4.0 * total)) / total)
    return (round(max(0.0, center - half) * 100.0, 1), round(min(1.0, center + half) * 100.0, 1))
