from __future__ import annotations

import argparse
import csv
import os
import resource
import sys
import time
from collections import Counter, defaultdict
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from typing import Any

import numpy as np

from barrierdrop_etl.cad_svg import build_map_cad_json, emit_preview_svg
from barrierdrop_etl.compliance import (
    check_git_history_objects,
    check_git_tracked_files,
    verify_public_data_dir,
)
from barrierdrop_etl.domain import load_all_domain
from barrierdrop_etl.exporter import build_and_export_all
from barrierdrop_etl.physics import evaluate_physics_and_groupkfold
from barrierdrop_etl.stream_worker import audit_series_abilities, parse_series_worker
from barrierdrop_etl.walkforward import run_walkforward_validation

REPO_ROOT = Path(__file__).resolve().parents[3]


def _resolve_data_dir(arg_val: str | None) -> Path:
    raw = arg_val or os.environ.get("STL_DATA_DIR")
    if not raw:
        raise SystemExit(
            "ERROR: STL_DATA_DIR not set. Pass --data-dir /path/to/stl-hackathon-2026-grid-starter "
            "or set STL_DATA_DIR env var."
        )
    p = Path(raw).expanduser().resolve()
    if not (p / "meta/games.csv").exists():
        raise SystemExit(f"ERROR: Invalid STL_DATA_DIR ({p}): missing meta/games.csv")
    return p


def _load_val_metadata(data_dir: Path) -> tuple[dict[str, dict[str, Any]], dict[str, dict[str, Any]], dict[str, int], dict[str, int]]:
    """Read meta/teams.csv, meta/series.csv (or val/series.csv), and meta/games.csv strictly on title=='val'."""
    team_meta: dict[str, dict[str, Any]] = {}
    with (data_dir / "meta/teams.csv").open(newline="", encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            if r.get("title") == "val":
                team_meta[str(r["team_id"])] = {
                    "team_id": str(r["team_id"]),
                    "name": str(r.get("name") or ""),
                    "events": str(r.get("events") or ""),
                }

    # Load series start timestamps & tournament names
    series_info: dict[str, dict[str, Any]] = {}
    val_series_csv = data_dir / "val/series.csv"
    if val_series_csv.exists():
        with val_series_csv.open(newline="", encoding="utf-8") as fh:
            for r in csv.DictReader(fh):
                sid = str(r.get("series_id") or r.get("id") or "")
                if sid:
                    tourn = str(r.get("tournament") or r.get("event") or r.get("tournament_name") or "")
                    series_info[sid] = {
                        "scheduled_start": str(r.get("start_time") or r.get("scheduled_start") or r.get("started_at") or ""),
                        "tournament": tourn,
                    }
    meta_series_csv = data_dir / "meta/series.csv"
    if meta_series_csv.exists():
        with meta_series_csv.open(newline="", encoding="utf-8") as fh:
            for r in csv.DictReader(fh):
                if r.get("title") != "val":
                    continue
                sid = str(r.get("series_id") or r.get("id") or "")
                if not sid:
                    continue
                tourn = str(r.get("tournament_name") or r.get("event") or r.get("tournament") or "")
                st = str(r.get("started_at") or r.get("scheduled_start") or r.get("start_time") or "")
                if sid not in series_info:
                    series_info[sid] = {"scheduled_start": st, "tournament": tourn}
                else:
                    if not series_info[sid]["scheduled_start"] and st:
                        series_info[sid]["scheduled_start"] = st
                    if not series_info[sid]["tournament"] and tourn:
                        series_info[sid]["tournament"] = tourn

    # Parse meta/games.csv strictly on title=='val', session_valid=='True', finished=='True'
    valid_games_by_sid: dict[str, set[str]] = defaultdict(set)
    game_num_by_sid: dict[str, dict[str, int]] = defaultdict(dict)
    first_start_by_sid: dict[str, str] = {}
    all_sids_in_games: set[str] = set()
    invalid_sids: set[str] = set()
    map_valid_games: Counter[str] = Counter()

    with (data_dir / "meta/games.csv").open(newline="", encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            if r.get("title") != "val":
                continue
            sid = str(r["series_id"])
            all_sids_in_games.add(sid)
            if r.get("session_valid") != "True":
                invalid_sids.add(sid)
                continue
            if r.get("finished") != "True":
                continue
            gid = str(r["game_id"])
            gnum = int(r.get("game_number") or 1)
            mname = str(r.get("map") or "").strip().lower()
            valid_games_by_sid[sid].add(gid)
            game_num_by_sid[sid][gid] = gnum
            if mname:
                map_valid_games[mname] += 1
            st = str(r.get("started_at") or "")
            if st and (sid not in first_start_by_sid or st < first_start_by_sid[sid]):
                first_start_by_sid[sid] = st

    # Enumerate all val/*.jsonl.zst present on disk
    disk_sids = sorted(
        p.name.replace("events_", "").replace("_grid.jsonl.zst", "")
        for p in (data_dir / "val").glob("events_*_grid.jsonl.zst")
    )

    series_meta: dict[str, dict[str, Any]] = {}
    for sid in disk_sids:
        vg = valid_games_by_sid.get(sid)
        if not vg or sid == "2855902":
            continue
        si = series_info.get(sid) or {}
        tourn = si.get("tournament") or ""
        sched = si.get("scheduled_start") or first_start_by_sid.get(sid) or ""
        series_meta[sid] = {
            "data_dir": str(data_dir),
            "valid_game_ids": sorted(vg),
            "game_num_map": game_num_by_sid[sid],
            "scheduled_start": sched,
            "tournament": tourn,
            "is_vct_americas_2025": ("vct americas" in tourn.lower() and "2025" in tourn.lower()),
        }

    counts = {
        "raw_val_series": len(disk_sids),
        "valid_series": len(series_meta),
        "excluded_invalid_series": len(disk_sids) - len(series_meta),
        "valid_finished_games": sum(map_valid_games.values()),
    }
    return (series_meta, team_meta, dict(map_valid_games), counts)


def cmd_audit_abilities(args: argparse.Namespace) -> int:
    data_dir = _resolve_data_dir(args.data_dir)
    _, _, agents = load_all_domain()
    set(agents["abilities"].keys())

    disk_sids = sorted(
        p.name.replace("events_", "").replace("_grid.jsonl.zst", "")
        for p in (data_dir / "val").glob("events_*_grid.jsonl.zst")
    )
    print(f"Auditing distinct ability IDs across {len(disk_sids)} VAL series (workers={args.workers})...")
    total_counts: Counter[str] = Counter()
    all_speeds: dict[str, list[float]] = defaultdict(list)
    tot_null = 0
    tot_in_false = 0

    with ProcessPoolExecutor(max_workers=args.workers, max_tasks_per_child=40) as ex:
        for res in ex.map(audit_series_abilities, [(s, str(data_dir)) for s in disk_sids], chunksize=8):
            for k, v in res["counts"].items():
                total_counts[k] += v
            for k, sp in res["speeds"].items():
                if len(all_speeds[k]) < 400:
                    all_speeds[k].extend(sp)
            tot_null += res["null_in_supp"]
            tot_in_false += res["in_false"]

    unmapped_high = []
    print(f"Total distinct ability IDs: {len(total_counts)} | null_in_supp={tot_null} | in_grid_false={tot_in_false}")
    for ab, cnt in total_counts.most_common():
        cls = (agents["abilities"].get(ab) or {}).get("class", "UNMAPPED")
        med_sp = float(np.median(all_speeds[ab])) if all_speeds[ab] else -1.0
        if cls == "UNMAPPED":
            print(f"  [UNMAPPED] {ab:26s} n={cnt:7d}  med_sp={med_sp:6.1f} cm/s")
            if cnt >= 20:
                unmapped_high.append((ab, cnt, med_sp))
    if unmapped_high:
        print(f"FAIL: {len(unmapped_high)} high-volume (n>=20) unmapped abilities found!")
        return 1
    print("PASS: 0 high-volume unmapped abilities.")
    return 0


def cmd_build(args: argparse.Namespace) -> int:
    t0 = time.perf_counter()
    data_dir = _resolve_data_dir(args.data_dir)
    zones, economy, agents = load_all_domain()
    series_meta, team_meta, map_valid_games, counts = _load_val_metadata(data_dir)

    sids = sorted(series_meta.keys())
    print(
        f"Streaming {len(sids)} valid VAL series (raw={counts['raw_val_series']}, "
        f"excluded={counts['excluded_invalid_series']}, valid_games={counts['valid_finished_games']}) "
        f"with workers={args.workers}..."
    )

    hygiene_totals: dict[str, int] = {
        "raw_val_series": counts["raw_val_series"],
        "excluded_invalid_series": counts["excluded_invalid_series"],
        "valid_series_processed": 0,
        "valid_finished_games": counts["valid_finished_games"],
        "series_1hz": 0,
        "series_5hz": 0,
        "dual_session_splits": 0,
        "rolled_back_games": 0,
        "merged_game_anomalies": 0,
        "null_ability_recovered": 0,
        "gap_exceeded_snapped": 0,
        "gap_exceeded_rejected": 0,
        "in_grid_false_total_seen": 0,
        "in_grid_false_scrubbed_reset": 0,
        "in_grid_false_kept_buyphase": 0,
        "in_grid_false_excluded_other": 0,
    }

    rounds_by_sid: dict[str, list[dict[str, Any]]] = {}
    ballistic_by_sid: dict[str, list[tuple[str, str, float, float, float, float, float]]] = {}
    all_rounds: list[dict[str, Any]] = []
    all_ballistic: list[tuple[str, str, float, float, float, float, float]] = []
    ability_counts: Counter[str] = Counter()
    ability_speeds: dict[str, list[float]] = defaultdict(list)
    op_player_counts: Counter[tuple[str, str, str, str, str]] = Counter()
    walk_cells: dict[str, set[tuple[int, int]]] = defaultdict(set)
    atk_freeze_cells: dict[str, set[tuple[int, int]]] = defaultdict(set)
    def_freeze_cells: dict[str, set[tuple[int, int]]] = defaultdict(set)
    plant_pts: dict[str, list[tuple[float, float]]] = defaultdict(list)
    series_order_raw: list[tuple[str, str, str]] = []

    work_items = [(sid, series_meta[sid], zones, economy, agents) for sid in sids]
    done_cnt = 0
    with ProcessPoolExecutor(max_workers=args.workers, max_tasks_per_child=40) as ex:
        for res in ex.map(parse_series_worker, work_items, chunksize=4):
            done_cnt += 1
            if done_cnt % 200 == 0 or done_cnt == len(work_items):
                print(f"  ... streamed {done_cnt}/{len(work_items)} series ({time.perf_counter() - t0:.1f}s)", flush=True)
            for hk, hv in res["hygiene"].items():
                hygiene_totals[hk] += hv
            if res.get("skipped"):
                continue
            sid = res["sid"]
            hz = res["hz"]
            hygiene_totals["valid_series_processed"] += 1
            if hz == "1Hz":
                hygiene_totals["series_1hz"] += 1
            else:
                hygiene_totals["series_5hz"] += 1
            series_order_raw.append((res["scheduled_start"], sid, hz))
            rounds_by_sid[sid] = res["rounds"]
            all_rounds.extend(res["rounds"])
            ballistic_by_sid[sid] = res["ballistic"]
            all_ballistic.extend(res["ballistic"])
            for ab, cnt in res["ability_counts"].items():
                ability_counts[ab] += cnt
            for ab, sp_list in res["ability_speeds"].items():
                if len(ability_speeds[ab]) < 1200:
                    ability_speeds[ab].extend(sp_list)
            for kstr, cnt in res["op_players"].items():
                t_id, mname, pname, ag, weap = kstr.split("|", 4)
                op_player_counts[(t_id, mname, pname, ag, weap)] += cnt
            for mname, clist in res["walk_cells"].items():
                walk_cells[mname].update(tuple(c) for c in clist)
            for mname, clist in res["atk_freeze_cells"].items():
                atk_freeze_cells[mname].update(tuple(c) for c in clist)
            for mname, clist in res["def_freeze_cells"].items():
                def_freeze_cells[mname].update(tuple(c) for c in clist)
            for mname, plist in res["plant_pts"].items():
                plant_pts[mname].extend(tuple(p) for p in plist)

    t_stream = time.perf_counter()
    print(f"Streamed {len(all_rounds)} valid rounds & {len(all_ballistic)} 5Hz damage hits in {t_stream - t0:.1f}s.")

    # 1. 4-Class Physics & 5-Fold GroupKFold CV
    physics_summary, effective_classes = evaluate_physics_and_groupkfold(
        all_ballistic, dict(ability_counts), ability_speeds, agents, economy
    )

    # 2. 717-Fold Expanding Chronological Walk-Forward + 2026-02-28 Holdout
    series_order = sorted(series_order_raw, key=lambda x: (x[0], x[1]))
    t_wf0 = time.perf_counter()
    walkforward_summary = run_walkforward_validation(
        series_order, rounds_by_sid, ballistic_by_sid, zones, economy, effective_classes
    )
    print(
        f"Walk-forward ({walkforward_summary['expanding_folds']} expanding folds + "
        f"{walkforward_summary['holdout_cutoff_date']} holdout) done in {time.perf_counter() - t_wf0:.2f}s."
    )

    # 3. 13 valorant-api-Anchored Manhattan-Orthogonal CAD Maps
    cad_payloads: dict[str, dict[str, Any]] = {}
    cad_metrics: list[dict[str, Any]] = []
    grid_cm = int(zones["_meta"]["cad_grid_cm"])
    obs_thresh = int(economy["film_tiers"]["cad_observed_corridor_min_games"])
    preview_dir = Path(args.emit_preview_svg).resolve() if args.emit_preview_svg else None

    for mname, mcfg in sorted(zones["maps"].items()):
        vg_m = int(map_valid_games.get(mname, 0))
        cad, cmet = build_map_cad_json(
            mname,
            mcfg,
            walk_cells.get(mname) or set(),
            atk_freeze_cells.get(mname) or set(),
            def_freeze_cells.get(mname) or set(),
            plant_pts.get(mname) or [],
            vg_m,
            grid_cm=grid_cm,
            observed_threshold_games=obs_thresh,
        )
        cad_payloads[mname] = cad
        cad_metrics.append(cmet)
        if preview_dir is not None:
            emit_preview_svg(cad, preview_dir / f"{mname}.svg")

    # 4. Export Public Data Bundle & docs/verified-metrics.json
    out_dir = Path(args.out_dir).resolve()
    docs_dir = REPO_ROOT / "docs"
    verified = build_and_export_all(
        out_dir,
        docs_dir,
        series_meta,
        team_meta,
        map_valid_games,
        all_rounds,
        op_player_counts,
        cad_payloads,
        cad_metrics,
        physics_summary,
        effective_classes,
        walkforward_summary,
        hygiene_totals,
        zones,
        economy,
        all_teams_mode=bool(args.all_teams),
    )

    # 5. Built-in post-build compliance assertion
    violations, stats = verify_public_data_dir(out_dir)
    rss_mb = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024.0
    print(
        f"Exported {stats['files']} files ({stats['raw_bytes']/1024:.1f} KB raw, "
        f"{stats['gzip_bytes']/1024:.1f} KB gz) in {time.perf_counter() - t0:.1f}s | parent max RSS={rss_mb:.1f} MB."
    )
    print(f"CAD max site centroid error: {verified['cad_max_centroid_error_m']:.2f} m")
    if violations:
        print("COMPLIANCE FAILURES:")
        for v in violations[:20]:
            print("  -", v)
        return 1
    print("PASS: GRID compliance, SVG allowlist, and < 512 KB gzip budget verified.")
    return 0


def cmd_verify_compliance(args: argparse.Namespace) -> int:
    data_dir = Path(args.data_dir).resolve()
    v1 = check_git_tracked_files(REPO_ROOT)
    v2 = check_git_history_objects(REPO_ROOT)
    v3, stats = verify_public_data_dir(data_dir)
    all_v = v1 + v2 + v3
    print(f"Checked git + {stats['files']} data files ({stats['gzip_bytes']/1024:.1f} KB gz).")
    if all_v:
        for v in all_v:
            print("FAIL:", v)
        return 1
    print("PASS: 0 GRID license or anti-reconstruction violations.")
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="barrierdrop-etl")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_aud = sub.add_parser("audit-abilities", help="Scan all 857 VAL series for unmapped ability IDs")
    p_aud.add_argument("--data-dir", default=None)
    p_aud.add_argument("--workers", type=int, default=4)
    p_aud.set_defaults(func=cmd_audit_abilities)

    p_bld = sub.add_parser("build", help="Run full 857-series ETL, walk-forward validation, and CAD map export")
    p_bld.add_argument("--data-dir", default=None)
    p_bld.add_argument("--out-dir", default=str(REPO_ROOT / "web/public/data"))
    p_bld.add_argument("--workers", type=int, default=4)
    p_bld.add_argument("--all-teams", action="store_true", help="Export all 160 teams locally (default: Top 38)")
    p_bld.add_argument("--emit-preview-svg", default=None, help="Optional gitignored dir for dev SVG previews")
    p_bld.set_defaults(func=cmd_build)

    p_ver = sub.add_parser("verify-compliance", help="Verify zero GRID raw files and anti-reconstruction rules")
    p_ver.add_argument("--data-dir", default=str(REPO_ROOT / "web/public/data"))
    p_ver.set_defaults(func=cmd_verify_compliance)

    ns = parser.parse_args(argv)
    return int(ns.func(ns))


if __name__ == "__main__":
    sys.exit(main())
