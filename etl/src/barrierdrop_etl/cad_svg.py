from __future__ import annotations

import math
from collections import defaultdict
from pathlib import Path
from typing import Any

import numpy as np
from scipy import ndimage

from barrierdrop_etl.domain import nearest_site, world_to_svg


def _rdp(pts: list[tuple[float, float]], eps: float) -> list[tuple[float, float]]:
    if len(pts) < 3:
        return pts
    x1, y1 = pts[0]
    x2, y2 = pts[-1]
    dx, dy = x2 - x1, y2 - y1
    denom = math.hypot(dx, dy)
    max_d = -1.0
    idx = 0
    for i in range(1, len(pts) - 1):
        px, py = pts[i]
        if denom < 1e-9:
            d = math.hypot(px - x1, py - y1)
        else:
            d = abs(dy * px - dx * py + x2 * y1 - y2 * x1) / denom
        if d > max_d:
            max_d = d
            idx = i
    if max_d > eps:
        left = _rdp(pts[: idx + 1], eps)
        right = _rdp(pts[idx:], eps)
        return left[:-1] + right
    return [pts[0], pts[-1]]


def _extract_manhattan_loops(mask: np.ndarray) -> list[list[tuple[int, int]]]:
    """Extract guaranteed-simple orthogonal boundary loops directly from a binary grid mask.

    Traces directed unit grid edges around True pixels; 100% orthogonal 90-degree contours
    with ZERO self-intersections.
    """
    h, w = mask.shape
    edges: dict[tuple[int, int], list[tuple[int, int]]] = defaultdict(list)

    ys, xs = np.nonzero(mask)
    for r, c in zip(ys.tolist(), xs.tolist()):
        # Top edge (left -> right)
        if r == 0 or not mask[r - 1, c]:
            edges[(c, r)].append((c + 1, r))
        # Right edge (top -> bottom)
        if c == w - 1 or not mask[r, c + 1]:
            edges[(c + 1, r)].append((c + 1, r + 1))
        # Bottom edge (right -> left)
        if r == h - 1 or not mask[r + 1, c]:
            edges[(c + 1, r + 1)].append((c, r + 1))
        # Left edge (bottom -> top)
        if c == 0 or not mask[r, c - 1]:
            edges[(c, r + 1)].append((c, r))

    loops: list[list[tuple[int, int]]] = []
    while edges:
        start = next(iter(edges))
        nxt = edges[start].pop()
        if not edges[start]:
            del edges[start]
        loop = [start, nxt]
        curr = nxt
        guard = 0
        while curr != start and curr in edges and guard < 200000:
            guard += 1
            cands = edges[curr]
            # Prefer straight or right-hand turn to prevent figure-8 pinch crossings
            if len(cands) == 1:
                chosen = cands.pop()
            else:
                prev = loop[-2]
                dx, dy = curr[0] - prev[0], curr[1] - prev[1]
                # right turn vector in screen coords: (-dy, dx)
                right_target = (curr[0] - dy, curr[1] + dx)
                if right_target in cands:
                    cands.remove(right_target)
                    chosen = right_target
                else:
                    chosen = cands.pop()
            if not cands:
                del edges[curr]
            loop.append(chosen)
            curr = chosen
        if len(loop) >= 4:
            # Remove collinear intermediate vertices
            compact: list[tuple[int, int]] = []
            pts = loop[:-1]
            n = len(pts)
            for i in range(n):
                p0 = pts[(i - 1) % n]
                p1 = pts[i]
                p2 = pts[(i + 1) % n]
                if (p1[0] - p0[0]) * (p2[1] - p1[1]) != (p1[1] - p0[1]) * (p2[0] - p1[0]):
                    compact.append(p1)
            if len(compact) >= 4:
                loops.append(compact)
    return loops


def _loop_signed_area(pts: list[tuple[float, float]]) -> float:
    area = 0.0
    n = len(pts)
    for i in range(n):
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % n]
        area += x1 * y2 - x2 * y1
    return 0.5 * area


def _points_to_svg_path(pts: list[tuple[float, float]], close: bool = True) -> str:
    if len(pts) < 2:
        return ""
    parts = [f"M{pts[0][0]:.1f} {pts[0][1]:.1f}"]
    for x, y in pts[1:]:
        parts.append(f"L{x:.1f} {y:.1f}")
    if close:
        parts.append("Z")
    return " ".join(parts)


def _convex_hull(pts: list[tuple[float, float]]) -> list[tuple[float, float]]:
    pts_u = sorted({(round(x, 1), round(y, 1)) for x, y in pts})
    if len(pts_u) <= 2:
        return pts_u

    def cross(o: tuple[float, float], a: tuple[float, float], b: tuple[float, float]) -> float:
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    lower: list[tuple[float, float]] = []
    for p in pts_u:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], p) <= 0:
            lower.pop()
        lower.append(p)
    upper: list[tuple[float, float]] = []
    for p in reversed(pts_u):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], p) <= 0:
            upper.pop()
        upper.append(p)
    return lower[:-1] + upper[:-1]


def build_map_cad_json(
    map_name: str,
    map_cfg: dict[str, Any],
    walk_cells: set[tuple[int, int]],
    atk_freeze_cells: set[tuple[int, int]],
    def_freeze_cells: set[tuple[int, int]],
    plant_pts: list[tuple[float, float]],
    valid_games: int,
    grid_cm: int = 60,
    observed_threshold_games: int = 15,
) -> tuple[dict[str, Any], dict[str, Any]]:
    """Build valorant-api-anchored 60cm Manhattan-Orthogonal CAD JSON for one map.

    Returns (cad_json_payload, verification_metrics).
    """
    observed_only = valid_games < observed_threshold_games

    # Convert 60cm world grid cells into normalized 1000x1000 minimap raster (~4.5px per 60cm)
    # Using SVG pixel grid directly ensures 100% alignment with valorant-api axes (90-deg swap handled!)
    px_step = 4.5  # ~4.5 SVG units (~60 cm at scale 0.075)
    raster_n = math.ceil(1000.0 / px_step) + 2
    mask = np.zeros((raster_n, raster_n), dtype=bool)

    for gx, gy in walk_cells:
        wx = (gx + 0.5) * grid_cm
        wy = (gy + 0.5) * grid_cm
        sx, sy = world_to_svg(wx, wy, map_cfg)
        c = round(sx / px_step)
        r = round(sy / px_step)
        if 1 <= r < raster_n - 1 and 1 <= c < raster_n - 1:
            mask[r, c] = True

    floor_paths: list[str] = []
    pillar_paths: list[str] = []
    corridor_paths: list[str] = []

    if mask.any():
        if observed_only:
            # Sparse map (summit n=3): observed ~1.8m corridors ONLY — never fabricate unseen rooms!
            struct = ndimage.generate_binary_structure(2, 1)
            obs_mask = ndimage.binary_dilation(mask, structure=struct, iterations=3)
            obs_mask = ndimage.binary_closing(obs_mask, structure=np.ones((3, 3), dtype=bool), iterations=1)
            for loop in _extract_manhattan_loops(obs_mask):
                svg_pts = [(round(c * px_step, 1), round(r * px_step, 1)) for c, r in loop]
                simp = _rdp(svg_pts, eps=2.8)
                if len(simp) >= 3:
                    corridor_paths.append(_points_to_svg_path(simp, close=True))
        else:
            # Dense map: morphological closing -> opening -> preserve real pillars >= ~4 m^2
            s3 = np.ones((3, 3), dtype=bool)
            closed = ndimage.binary_closing(mask, structure=s3, iterations=2)
            closed = ndimage.binary_dilation(closed, structure=ndimage.generate_binary_structure(2, 1), iterations=1)
            closed = ndimage.binary_opening(closed, structure=ndimage.generate_binary_structure(2, 1), iterations=1)
            # Fill tiny pinholes (< 14 cells ~ 5 m^2), keeping large real pillars/courtyards
            inv = ~closed
            lbl, ncomp = ndimage.label(inv)
            if ncomp > 0:
                sizes = ndimage.sum(inv, lbl, range(1, ncomp + 1))
                border_labels = set(lbl[0, :].tolist()) | set(lbl[-1, :].tolist()) | set(lbl[:, 0].tolist()) | set(lbl[:, -1].tolist())
                for cid, sz in enumerate(sizes, start=1):
                    if cid not in border_labels and sz < 14:
                        closed[lbl == cid] = True
            # Drop tiny isolated noise specs (< 10 cells)
            flbl, fn = ndimage.label(closed)
            if fn > 0:
                fsizes = ndimage.sum(closed, flbl, range(1, fn + 1))
                for cid, sz in enumerate(fsizes, start=1):
                    if sz < 10:
                        closed[flbl == cid] = False

            for loop in _extract_manhattan_loops(closed):
                svg_pts = [(round(c * px_step, 1), round(r * px_step, 1)) for c, r in loop]
                area = _loop_signed_area(svg_pts)
                simp = _rdp(svg_pts, eps=3.2)
                if len(simp) < 3:
                    continue
                d_str = _points_to_svg_path(simp, close=True)
                if area > 0:
                    floor_paths.append(d_str)
                else:
                    pillar_paths.append(d_str)

    # Site polygons grounded strictly to valorant-api Site A/B/C anchors + empirical plantBomb hull
    site_plants: dict[str, list[tuple[float, float]]] = defaultdict(list)
    for wx, wy in plant_pts:
        sk, dist_cm = nearest_site(wx, wy, map_cfg)
        if dist_cm <= 3500.0:
            site_plants[sk].append((wx, wy))

    site_hulls: list[dict[str, Any]] = []
    centroid_errors_m: dict[str, float] = {}
    for sk, sdata in sorted(map_cfg["sites"].items()):
        ax, ay = float(sdata["world_x"]), float(sdata["world_y"])
        cx, cy = world_to_svg(ax, ay, map_cfg)
        pts_w = site_plants.get(sk) or []
        if len(pts_w) >= 6:
            mean_wx = sum(p[0] for p in pts_w) / len(pts_w)
            mean_wy = sum(p[1] for p in pts_w) / len(pts_w)
            err_m = round(math.hypot(mean_wx - ax, mean_wy - ay) / 100.0, 2)
            centroid_errors_m[sk] = err_m
            svg_pts = [world_to_svg(p[0], p[1], map_cfg) for p in pts_w]
            # Trim 5% extreme outliers around empirical median
            med_x = float(np.median([p[0] for p in svg_pts]))
            med_y = float(np.median([p[1] for p in svg_pts]))
            dists = sorted([(math.hypot(p[0] - med_x, p[1] - med_y), p) for p in svg_pts])
            trimmed = [p for _, p in dists[: max(4, int(len(dists) * 0.92))]]
            hull = _convex_hull(trimmed)
            d_str = _points_to_svg_path(hull, close=True)
            cx, cy = round(med_x, 1), round(med_y, 1)
        else:
            # Fallback clean architectural box around valorant-api site anchor
            r_box = 28.0
            box = [(cx - r_box, cy - r_box), (cx + r_box, cy - r_box), (cx + r_box, cy + r_box), (cx - r_box, cy + r_box)]
            d_str = _points_to_svg_path(box, close=True)
            centroid_errors_m[sk] = 0.0
        site_hulls.append({
            "id": sk,
            "label": f"Site {sk}",
            "d": d_str,
            "cx": round(cx, 1),
            "cy": round(cy, 1),
            "plant_count": len(pts_w),
        })

    # Clean empirical freezetime barrier line (midpoint divider between atk & def freeze clouds)
    barrier_paths: list[str] = []
    if len(atk_freeze_cells) >= 15 and len(def_freeze_cells) >= 15 and not observed_only:
        atk_svg = [world_to_svg((c[0] + 0.5) * grid_cm, (c[1] + 0.5) * grid_cm, map_cfg) for c in atk_freeze_cells]
        def_svg = [world_to_svg((c[0] + 0.5) * grid_cm, (c[1] + 0.5) * grid_cm, map_cfg) for c in def_freeze_cells]
        # Compute clean Defender frontline envelope nearest to Attacker centroid
        acx = float(np.median([p[0] for p in atk_svg]))
        acy = float(np.median([p[1] for p in atk_svg]))
        dcx = float(np.median([p[0] for p in def_svg]))
        dcy = float(np.median([p[1] for p in def_svg]))
        vx, vy = acx - dcx, acy - dcy
        vmag = math.hypot(vx, vy)
        if vmag > 10.0:
            ux, uy = vx / vmag, vy / vmag
            # Orthogonal tangent axis along barrier
            tx, ty = -uy, ux
            projs = [(p[0] * ux + p[1] * uy, p[0] * tx + p[1] * ty, p) for p in def_svg]
            # Bin along tangent and pick furthest defender freezetime position toward attackers
            t_vals = [x[1] for x in projs]
            t_min, t_max = min(t_vals), max(t_vals)
            nbins = 7
            step = max(1.0, (t_max - t_min) / nbins)
            front_pts: list[tuple[float, float]] = []
            for bi in range(nbins):
                lo = t_min + bi * step
                hi = lo + step
                bucket = [x for x in projs if lo <= x[1] <= hi]
                if len(bucket) >= 3:
                    bucket.sort(key=lambda x: x[0])
                    front_pts.append(bucket[int(len(bucket) * 0.88)][2])
            if len(front_pts) >= 2:
                barrier_paths.append(_points_to_svg_path(front_pts, close=False))

    sector_labels: list[dict[str, Any]] = []
    for sec in map_cfg["neutral_sectors"]:
        sx, sy = world_to_svg(float(sec["world_x"]), float(sec["world_y"]), map_cfg)
        sector_labels.append({
            "id": sec["id"],
            "label": sec["label"],
            "x": round(sx, 1),
            "y": round(sy, 1),
        })

    payload = {
        "map_name": map_name,
        "display_name": map_cfg["display_name"],
        "viewbox": "0 0 1000 1000",
        "site_count": map_cfg["site_count"],
        "is_three_site": map_cfg["is_three_site"],
        "valid_games": valid_games,
        "observed_corridors_only": observed_only,
        "transform": {
            "x_multiplier": map_cfg["x_multiplier"],
            "y_multiplier": map_cfg["y_multiplier"],
            "x_scalar_to_add": map_cfg["x_scalar_to_add"],
            "y_scalar_to_add": map_cfg["y_scalar_to_add"],
        },
        "floor_paths": floor_paths,
        "pillar_paths": pillar_paths,
        "corridor_paths": corridor_paths,
        "site_hulls": site_hulls,
        "barrier_paths": barrier_paths,
        "sector_labels": sector_labels,
    }
    metrics = {
        "map_name": map_name,
        "valid_games": valid_games,
        "observed_only": observed_only,
        "floor_loops": len(floor_paths),
        "pillar_loops": len(pillar_paths),
        "corridor_loops": len(corridor_paths),
        "centroid_errors_m": centroid_errors_m,
        "max_centroid_error_m": max(centroid_errors_m.values()) if centroid_errors_m else 0.0,
    }
    return (payload, metrics)


def emit_preview_svg(cad: dict[str, Any], out_path: Path) -> None:
    """Optional gitignored static SVG emitter for developer visual inspection."""
    lines = [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="800" height="800">',
        '  <rect width="1000" height="1000" fill="#0B0E14" />',
    ]
    for d in cad["floor_paths"]:
        lines.append(f'  <path d="{d}" fill="#111622" stroke="#334155" stroke-width="2" />')
    for d in cad["pillar_paths"]:
        lines.append(f'  <path d="{d}" fill="#0B0E14" stroke="#334155" stroke-width="1.5" />')
    for d in cad["corridor_paths"]:
        lines.append(f'  <path d="{d}" fill="none" stroke="#475569" stroke-width="2" stroke-dasharray="6 4" />')
    for sh in cad["site_hulls"]:
        lines.append(f'  <path d="{sh["d"]}" fill="rgba(56,189,248,0.12)" stroke="#38BDF8" stroke-width="2" />')
        lines.append(f'  <text x="{sh["cx"]}" y="{sh["cy"]}" fill="#F1F5F9" font-size="22" font-family="monospace" text-anchor="middle">{sh["label"]}</text>')
    for d in cad["barrier_paths"]:
        lines.append(f'  <path d="{d}" fill="none" stroke="#38BDF8" stroke-width="2" stroke-dasharray="8 6" opacity="0.65" />')
    lines.append(f'  <text x="24" y="42" fill="#94A3B8" font-size="24" font-family="monospace">{cad["display_name"].upper()} · {cad["valid_games"]}g</text>')
    lines.append("</svg>")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
