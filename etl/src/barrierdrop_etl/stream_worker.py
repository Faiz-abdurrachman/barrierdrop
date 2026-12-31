from __future__ import annotations

import math
import statistics
from collections import Counter, defaultdict
from compression import zstd
from datetime import datetime
from pathlib import Path
from typing import Any

try:
    import orjson

    def _loads(line: bytes | str) -> Any:
        return orjson.loads(line)
except ImportError:
    import json

    def _loads(line: bytes | str) -> Any:
        return json.loads(line)


from barrierdrop_etl.domain import nearest_neutral_sector, nearest_site


def _iso_to_s(ts: str) -> float:
    if not ts:
        return 0.0
    return datetime.fromisoformat(ts).timestamp()


def _resolve_supplement_pose(
    sr: dict[str, Any] | None,
    hz: str,
    economy: dict[str, Any],
) -> tuple[dict[str, float] | None, dict[str, float] | None, dict[str, float] | None, str]:
    """5-state supplement quality handler. Never interpolates across gap_exceeded."""
    if not sr:
        return (None, None, None, "no_supplement")
    qual = str(sr.get("quality") or "missing_both")
    thresh = int(
        economy["spatial_and_timing"]["gap_threshold_ms_5hz"]
        if hz == "5Hz"
        else economy["spatial_and_timing"]["gap_threshold_ms_1hz"]
    )
    if qual == "ok":
        interp = sr.get("interpolated")
        if interp and interp.get("position") and interp.get("view") and interp.get("velocity"):
            return (interp["position"], interp["view"], interp["velocity"], "ok")
        return (None, None, None, "missing_both")

    if qual == "gap_exceeded":
        fb, fa = sr.get("frame_before"), sr.get("frame_after")
        cands = []
        if fb and fb.get("position") and abs(float(fb.get("offset_ms", 1e9))) <= thresh:
            cands.append((abs(float(fb["offset_ms"])), fb))
        if fa and fa.get("position") and abs(float(fa.get("offset_ms", 1e9))) <= thresh:
            cands.append((abs(float(fa["offset_ms"])), fa))
        if cands:
            cands.sort(key=lambda x: x[0])
            pick = cands[0][1]
            return (pick.get("position"), pick.get("view"), pick.get("velocity"), "gap_snapped")
        return (None, None, None, "gap_rejected")

    if qual in ("missing_after", "missing_before"):
        pick = sr.get("frame_before") if qual == "missing_after" else sr.get("frame_after")
        if pick and pick.get("position") and abs(float(pick.get("offset_ms", 1e9))) <= thresh:
            return (pick.get("position"), pick.get("view"), pick.get("velocity"), qual)
        return (None, None, None, "gap_rejected")

    return (None, None, None, "missing_both")


def audit_series_abilities(args: tuple[str, str]) -> dict[str, Any]:
    """Lightweight worker scanning 1 series supplement + feed for all distinct ability IDs & speeds."""
    sid, data_dir_str = args
    base = Path(data_dir_str)
    sup_path = base / f"val-ability-supplements/{sid}.jsonl.zst"
    val_path = base / f"val/events_{sid}_grid.jsonl.zst"
    counts: Counter[str] = Counter()
    null_in_supp = 0
    in_false_cnt = 0
    speeds: dict[str, list[float]] = defaultdict(list)

    if sup_path.exists():
        with zstd.open(sup_path, "rb") as fh:
            for line in fh:
                r = _loads(line)
                ab = r.get("ability")
                if not r.get("in_grid"):
                    in_false_cnt += 1
                if ab is None:
                    null_in_supp += 1
                    continue
                ab_norm = str(ab).strip().lower()
                counts[ab_norm] += 1
                if r.get("quality") == "ok" and len(speeds[ab_norm]) < 40:
                    vel = (r.get("interpolated") or {}).get("velocity")
                    if vel:
                        speeds[ab_norm].append(math.hypot(float(vel["x"]), float(vel["y"])))
    elif val_path.exists():
        with zstd.open(val_path, "rb") as fh:
            for line in fh:
                if b"player-used-ability" not in line:
                    continue
                env = _loads(line)
                for ev in env.get("events", []):
                    if ev.get("type") == "player-used-ability":
                        ab = (ev.get("target", {}).get("id") or "").strip().lower()
                        if ab:
                            counts[ab] += 1
    return {
        "sid": sid,
        "counts": dict(counts),
        "null_in_supp": null_in_supp,
        "in_false": in_false_cnt,
        "speeds": {k: v for k, v in speeds.items()},
    }


def parse_series_worker(args: tuple[str, dict[str, Any], dict[str, Any], dict[str, Any], dict[str, Any]]) -> dict[str, Any]:
    """Single-pass streaming ETL worker for one VALORANT series.

    Enforces all 8 hygiene guards, causal de-biasing fields (t_cast < t_first_kill & first_contact_pos),
    60cm quantized walkable cells per map, and 5Hz Class-A ability-to-damage samples.
    Peak worker RSS stays ~50-75 MB.
    """
    sid, meta_info, zones, economy, agents = args
    base = Path(meta_info["data_dir"])
    val_path = base / f"val/events_{sid}_grid.jsonl.zst"
    sup_path = base / f"val-ability-supplements/{sid}.jsonl.zst"

    valid_game_ids: set[str] = set(meta_info["valid_game_ids"])
    game_num_map: dict[str, int] = dict(meta_info["game_num_map"])
    scheduled_start: str = str(meta_info.get("scheduled_start") or "")
    tournament: str = str(meta_info.get("tournament") or "")
    is_vct_americas_2025: bool = bool(meta_info.get("is_vct_americas_2025", False))

    hygiene = {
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

    if not val_path.exists():
        return {"sid": sid, "skipped": True, "reason": "missing_val_feed", "hygiene": hygiene}

    # 1. Load supplement indexed by grid_event_id + keep in_grid:false timestamps for exact audit
    supp_in_grid: dict[str, dict[str, Any]] = {}
    supp_in_false: list[tuple[float, str, str]] = []  # (ts_s, ability_norm, player_id)
    dts: list[float] = []
    ability_meta = agents["abilities"]
    sentinel_agents = set(agents["sentinel_agents"])
    anti_op_abilities = set(agents["anti_op_abilities"])
    placeable_buy_abilities = {
        k for k, v in ability_meta.items() if v.get("class") == "B_PLACEABLE_ANCHOR" and v.get("buy_phase_anchor")
    }
    class_a_abilities = {k for k, v in ability_meta.items() if v.get("class") == "A_BALLISTIC_CORRIDOR"}

    if sup_path.exists():
        with zstd.open(sup_path, "rb") as fh:
            for line in fh:
                r = _loads(line)
                fb, fa = r.get("frame_before"), r.get("frame_after")
                if fb and fa and len(dts) < 600:
                    dts.append(float(fa["offset_ms"]) - float(fb["offset_ms"]))
                if r.get("in_grid"):
                    gid = r.get("grid_event_id")
                    if gid:
                        supp_in_grid[str(gid)] = r
                else:
                    hygiene["in_grid_false_total_seen"] += 1
                    ts_raw = r.get("occurred_at") or ""
                    ab_raw = (r.get("ability") or "").strip().lower()
                    pid_raw = str(r.get("player_id") or "")
                    if ts_raw:
                        supp_in_false.append((_iso_to_s(ts_raw), ab_raw, pid_raw))

    med_dt = statistics.median(dts) if dts else (1000.0 if is_vct_americas_2025 else 200.0)
    hz = "1Hz" if (is_vct_americas_2025 or med_dt > 500.0) else "5Hz"

    # 2. Stream GRID events with all 8 hygiene guards
    rolled_back: set[str] = set()
    game_map_seen: dict[str, str] = {}
    game_max_round: dict[str, int] = defaultdict(int)
    merged_anomaly_games: set[str] = set()
    freezetime_windows: list[tuple[float, float]] = []

    rounds_out: list[dict[str, Any]] = []
    ballistic_samples: list[tuple[str, str, float, float, float, float, float]] = []
    # (ability, sid, pitch_deg, speed_cms, v_fwd_cms, dist_m, cos_a)
    ability_speeds: dict[str, list[float]] = defaultdict(list)
    ability_total_counts: Counter[str] = Counter()
    op_player_counts: Counter[tuple[str, str, str, str, str]] = Counter()
    # (team_id, map_name, player_name, agent, weapon) -> count

    # Compact 60cm quantized spatial clouds per map (world_cm // 60)
    grid_cm = int(zones["_meta"]["cad_grid_cm"])
    walk_cells: dict[str, set[tuple[int, int]]] = defaultdict(set)
    atk_freeze_cells: dict[str, set[tuple[int, int]]] = defaultdict(set)
    def_freeze_cells: dict[str, set[tuple[int, int]]] = defaultdict(set)
    plant_pts: dict[str, list[tuple[float, float]]] = defaultdict(list)

    cur_game_id: str | None = None
    cur_map: str | None = None
    cur_round_num = 0
    in_freeze = False
    freeze_start_ts: float | None = None
    freeze_end_ts: float | None = None
    round_state: dict[str, Any] | None = None
    recent_casts: dict[tuple[str, str], list[tuple[float, dict[str, float], dict[str, float], dict[str, float]]]] = defaultdict(list)
    player_meta: dict[str, dict[str, Any]] = {}
    session_idx = 0

    maps_cfg = zones["maps"]
    max_dt_dmg = float(economy["spatial_and_timing"]["ability_damage_match_max_dt_sec"])
    open_win = float(economy["spatial_and_timing"]["opening_window_sec"])
    op_pun_win = float(economy["spatial_and_timing"]["op_punish_window_sec"])
    primary_weapons = set(economy["full_buy"]["primary_weapons"])

    wanted_bytes = (
        b"grid-started-feed",
        b"series-started-game",
        b"series-!started-game",
        b"game-started-round",
        b"round-started-freezetime",
        b"round-ended-freezetime",
        b"player-used-ability",
        b"player-damaged-player",
        b"player-killed-player",
        b"player-completed-plantBomb",
        b"team-won-round",
    )

    with zstd.open(val_path, "rb") as fh:
        for line in fh:
            if not any(tok in line for tok in wanted_bytes):
                continue
            env = _loads(line)
            ts_str = env.get("occurredAt") or ""
            ts_s = _iso_to_s(ts_str) if ts_str else 0.0
            for ev in env.get("events", []):
                et = ev.get("type")

                # Guard 3: Dual-session split on grid-started-feed
                if et == "grid-started-feed":
                    session_idx += 1
                    if session_idx > 1:
                        hygiene["dual_session_splits"] += 1
                    cur_game_id = None
                    cur_map = None
                    cur_round_num = 0
                    in_freeze = False
                    round_state = None
                    recent_casts.clear()
                    player_meta.clear()
                    continue

                # Guard 4: Rolled-back game scrub
                if et == "series-!started-game":
                    tg = str((ev.get("target") or {}).get("id") or "")
                    if tg:
                        rolled_back.add(tg)
                        hygiene["rolled_back_games"] += 1
                    continue

                if ev.get("includesFullState") and ev.get("seriesState"):
                    ss = ev["seriesState"]
                    gs = ss.get("games") or []
                    if gs:
                        g = gs[-1]
                        gid = str(g.get("id") or "")
                        mname = str((g.get("map") or {}).get("name") or "").strip().lower()
                        # Guard 5: Merged-game anomaly check (map mutation inside same game_id)
                        if gid and mname:
                            prev_m = game_map_seen.get(gid)
                            if prev_m and prev_m != mname:
                                merged_anomaly_games.add(gid)
                                hygiene["merged_game_anomalies"] += 1
                            else:
                                game_map_seen[gid] = mname
                        if gid != cur_game_id:
                            cur_game_id = gid
                            cur_round_num = 0
                        cur_map = mname
                        for tm in g.get("teams") or []:
                            t_id = str(tm.get("id") or "")
                            t_name = str(tm.get("name") or "")
                            t_side = str(tm.get("side") or "")
                            for pl in tm.get("players") or []:
                                pid = str(pl.get("id") or "")
                                ch = pl.get("character") or {}
                                ag = str(ch.get("name") or ch.get("id") or "").strip().lower()
                                player_meta[pid] = {
                                    "name": str(pl.get("name") or ""),
                                    "team_id": t_id,
                                    "team_name": t_name,
                                    "side": t_side,
                                    "agent": ag,
                                }

                if et == "round-started-freezetime":
                    in_freeze = True
                    freeze_start_ts = ts_s
                    freeze_end_ts = None
                    cur_round_num += 1
                    if cur_game_id:
                        if cur_round_num < game_max_round[cur_game_id]:
                            merged_anomaly_games.add(cur_game_id)
                            hygiene["merged_game_anomalies"] += 1
                        else:
                            game_max_round[cur_game_id] = cur_round_num
                    recent_casts.clear()
                    round_state = {
                        "series_id": sid,
                        "game_id": cur_game_id,
                        "game_number": game_num_map.get(cur_game_id or "", 1),
                        "map": cur_map,
                        "round_number": cur_round_num,
                        "scheduled_start": scheduled_start,
                        "tournament": tournament,
                        "hz": hz,
                        "att_team_id": None,
                        "def_team_id": None,
                        "att_team_name": None,
                        "def_team_name": None,
                        "att_loadout": 0,
                        "def_loadout": 0,
                        "att_networth": 0,
                        "def_networth": 0,
                        "att_primaries": 0,
                        "def_primaries": 0,
                        "def_has_sentinel": False,
                        "def_ops": [],
                        "def_op_ids": set(),
                        "freeze_anchors": [],  # (site_key, ability, wx, wy)
                        "early_casts": [],  # (ability, physics_class, speed, wx, wy, vx, vy, side, elapsed, before_fk)
                        "att_anti_op_0_20_raw": 0,
                        "att_anti_op_pre_fk": 0,
                        "first_kill_s": None,
                        "first_contact_pos": None,
                        "plant_pos": None,
                        "plant_site": None,
                        "op_0_20_kill": False,
                        "op_0_20_dmg": False,
                        "op_died_0_25": False,
                        "winner_side": None,
                    }

                elif et == "round-ended-freezetime":
                    in_freeze = False
                    freeze_end_ts = ts_s
                    if freeze_start_ts is not None:
                        freezetime_windows.append((freeze_start_ts, ts_s))
                    if round_state is not None and ev.get("includesFullState") and ev.get("seriesState"):
                        gs = ev["seriesState"].get("games") or []
                        if gs:
                            g = gs[-1]
                            gid = str(g.get("id") or "")
                            mname = str((g.get("map") or {}).get("name") or "").strip().lower()
                            round_state["game_id"] = gid
                            round_state["game_number"] = game_num_map.get(gid, round_state["game_number"])
                            round_state["map"] = mname
                            for tm in g.get("teams") or []:
                                side = str(tm.get("side") or "")
                                lv = int(tm.get("loadoutValue") or 0)
                                nw = int(tm.get("netWorth") or 0)
                                t_id = str(tm.get("id") or "")
                                t_name = str(tm.get("name") or "")
                                prim_cnt = 0
                                for pl in tm.get("players") or []:
                                    pid = str(pl.get("id") or "")
                                    pname = str(pl.get("name") or "")
                                    ag = str((pl.get("character") or {}).get("name") or "").strip().lower()
                                    gp = pl.get("position")
                                    if gp and mname in maps_cfg and gid in valid_game_ids and gid not in rolled_back:
                                        cell = (int(float(gp["x"]) // grid_cm), int(float(gp["y"]) // grid_cm))
                                        walk_cells[mname].add(cell)
                                        if side == "attacker":
                                            atk_freeze_cells[mname].add(cell)
                                        elif side == "defender":
                                            def_freeze_cells[mname].add(cell)
                                    if side == "defender" and ag in sentinel_agents:
                                        round_state["def_has_sentinel"] = True
                                    inv = (pl.get("inventory") or {}).get("items") or []
                                    has_prim = False
                                    for it in inv:
                                        wname = str(it.get("id") or it.get("name") or "").strip().lower()
                                        if wname in primary_weapons:
                                            has_prim = True
                                        if wname in ("operator", "outlaw") and side == "defender":
                                            round_state["def_ops"].append({"player_id": pid, "name": pname, "agent": ag, "weapon": wname})
                                            round_state["def_op_ids"].add(pid)
                                            if gid in valid_game_ids and gid not in rolled_back:
                                                op_player_counts[(t_id, mname, pname, ag, wname)] += 1
                                    if has_prim:
                                        prim_cnt += 1
                                if side == "attacker":
                                    round_state["att_team_id"] = t_id
                                    round_state["att_team_name"] = t_name
                                    round_state["att_loadout"] = lv
                                    round_state["att_networth"] = nw
                                    round_state["att_primaries"] = prim_cnt
                                elif side == "defender":
                                    round_state["def_team_id"] = t_id
                                    round_state["def_team_name"] = t_name
                                    round_state["def_loadout"] = lv
                                    round_state["def_networth"] = nw
                                    round_state["def_primaries"] = prim_cnt

                elif et == "player-used-ability" and round_state is not None:
                    gid = str(round_state.get("game_id") or "")
                    mname = str(round_state.get("map") or "")
                    pid = str((ev.get("actor") or {}).get("id") or "")
                    ev_id = str(ev.get("id") or "")
                    sr = supp_in_grid.get(ev_id)
                    ab = str((ev.get("target") or {}).get("id") or ((ev.get("target") or {}).get("state") or {}).get("id") or "").strip().lower()
                    if sr and sr.get("ability") is None and ab:
                        hygiene["null_ability_recovered"] += 1
                    elif not ab and sr and sr.get("ability"):
                        ab = str(sr["ability"]).strip().lower()
                    if not ab:
                        continue

                    ability_total_counts[ab] += 1
                    pos, view, vel, qstate = _resolve_supplement_pose(sr, hz, economy)
                    if qstate == "gap_snapped":
                        hygiene["gap_exceeded_snapped"] += 1
                    elif qstate == "gap_rejected":
                        hygiene["gap_exceeded_rejected"] += 1
                    if not pos:
                        gp = (((ev.get("actor") or {}).get("state") or {}).get("game") or {}).get("position")
                        if gp:
                            pos = {"x": float(gp["x"]), "y": float(gp["y"]), "z": 0.0}

                    if pos and mname in maps_cfg and gid in valid_game_ids and gid not in rolled_back:
                        walk_cells[mname].add((int(float(pos["x"]) // grid_cm), int(float(pos["y"]) // grid_cm)))

                    speed_cms = math.hypot(float(vel["x"]), float(vel["y"])) if vel else None
                    if speed_cms is not None and qstate == "ok" and len(ability_speeds[ab]) < 60:
                        ability_speeds[ab].append(speed_cms)

                    pm = player_meta.get(pid) or {}
                    side = pm.get("side")
                    if in_freeze:
                        if side == "defender" and ab in placeable_buy_abilities and pos and mname in maps_cfg:
                            sk, _ = nearest_site(float(pos["x"]), float(pos["y"]), maps_cfg[mname])
                            round_state["freeze_anchors"].append((sk, ab, float(pos["x"]), float(pos["y"])))
                    else:
                        elapsed = (ts_s - freeze_end_ts) if freeze_end_ts is not None else None
                        if elapsed is not None and 0.0 <= elapsed <= open_win:
                            before_fk = round_state["first_kill_s"] is None or elapsed < round_state["first_kill_s"]
                            if side == "attacker" and ab in anti_op_abilities:
                                round_state["att_anti_op_0_20_raw"] += 1
                                if before_fk:
                                    round_state["att_anti_op_pre_fk"] += 1
                            ab_cls = (ability_meta.get(ab) or {}).get("class", "D_OVERLAY_REFUSED")
                            if pos and side == "defender":
                                vx = float(view["x"]) if view else 0.0
                                vy = float(view["y"]) if view else 0.0
                                round_state["early_casts"].append(
                                    (ab, ab_cls, speed_cms, float(pos["x"]), float(pos["y"]), vx, vy, side, elapsed, qstate)
                                )
                        if pos and view and vel and qstate == "ok" and ab in class_a_abilities and hz == "5Hz":
                            recent_casts[(pid, ab)].append((ts_s, pos, view, vel))

                elif et == "player-damaged-player" and round_state is not None:
                    gid = str(round_state.get("game_id") or "")
                    mname = str(round_state.get("map") or "")
                    aid = str((ev.get("actor") or {}).get("id") or "")
                    a_pos = (((ev.get("actor") or {}).get("state") or {}).get("game") or {}).get("position")
                    t_pos = (((ev.get("target") or {}).get("state") or {}).get("game") or {}).get("position")
                    if mname in maps_cfg and gid in valid_game_ids and gid not in rolled_back:
                        if a_pos:
                            walk_cells[mname].add((int(float(a_pos["x"]) // grid_cm), int(float(a_pos["y"]) // grid_cm)))
                        if t_pos:
                            walk_cells[mname].add((int(float(t_pos["x"]) // grid_cm), int(float(t_pos["y"]) // grid_cm)))

                    if not in_freeze and freeze_end_ts is not None:
                        elapsed = ts_s - freeze_end_ts
                        if round_state["first_contact_pos"] is None and elapsed >= 0.0:
                            pm_a = player_meta.get(aid) or {}
                            if pm_a.get("side") == "attacker" and a_pos:
                                round_state["first_contact_pos"] = (float(a_pos["x"]), float(a_pos["y"]))
                            elif t_pos:
                                round_state["first_contact_pos"] = (float(t_pos["x"]), float(t_pos["y"]))
                        if aid in round_state["def_op_ids"] and 0.0 <= elapsed <= open_win:
                            round_state["op_0_20_dmg"] = True

                    # Match Class A ability-to-damage hit (5Hz quality=="ok")
                    if hz == "5Hz" and t_pos and gid in valid_game_ids and gid not in rolled_back:
                        ds = ((((ev.get("actor") or {}).get("stateDelta") or {}).get("game") or {}).get("damageDealtSources")) or []
                        for s_item in ds:
                            sname = str((s_item.get("source") or {}).get("name") or "").strip().lower()
                            if sname in class_a_abilities:
                                cands = recent_casts.get((aid, sname))
                                if not cands:
                                    continue
                                matched = None
                                for c_ts, c_pos, c_view, c_vel in reversed(cands):
                                    dt = ts_s - c_ts
                                    if 0.0 < dt <= max_dt_dmg:
                                        matched = (c_pos, c_view, c_vel)
                                        break
                                if matched:
                                    c_pos, c_view, c_vel = matched
                                    dx = (float(t_pos["x"]) - float(c_pos["x"])) / 100.0
                                    dy = (float(t_pos["y"]) - float(c_pos["y"])) / 100.0
                                    dist_m = math.hypot(dx, dy)
                                    v2n = math.hypot(float(c_view["x"]), float(c_view["y"]))
                                    if dist_m >= 1.0 and v2n > 1e-6:
                                        ux, uy = float(c_view["x"]) / v2n, float(c_view["y"]) / v2n
                                        cos_a = max(-1.0, min(1.0, (dx * ux + dy * uy) / dist_m))
                                        pitch_deg = math.degrees(math.asin(max(-1.0, min(1.0, float(c_view["z"])))))
                                        sp = math.hypot(float(c_vel["x"]), float(c_vel["y"]))
                                        v_fwd = float(c_vel["x"]) * ux + float(c_vel["y"]) * uy
                                        ballistic_samples.append((sname, sid, pitch_deg, sp, v_fwd, dist_m, cos_a))

                elif et == "player-killed-player" and round_state is not None:
                    gid = str(round_state.get("game_id") or "")
                    mname = str(round_state.get("map") or "")
                    aid = str((ev.get("actor") or {}).get("id") or "")
                    tid = str((ev.get("target") or {}).get("id") or "")
                    a_pos = (((ev.get("actor") or {}).get("state") or {}).get("game") or {}).get("position")
                    t_pos = (((ev.get("target") or {}).get("state") or {}).get("game") or {}).get("position")
                    if mname in maps_cfg and gid in valid_game_ids and gid not in rolled_back:
                        if a_pos:
                            walk_cells[mname].add((int(float(a_pos["x"]) // grid_cm), int(float(a_pos["y"]) // grid_cm)))
                        if t_pos:
                            walk_cells[mname].add((int(float(t_pos["x"]) // grid_cm), int(float(t_pos["y"]) // grid_cm)))
                    if not in_freeze and freeze_end_ts is not None:
                        elapsed = ts_s - freeze_end_ts
                        if elapsed >= 0.0 and round_state["first_kill_s"] is None:
                            round_state["first_kill_s"] = elapsed
                        if round_state["first_contact_pos"] is None and elapsed >= 0.0:
                            pm_a = player_meta.get(aid) or {}
                            if pm_a.get("side") == "attacker" and a_pos:
                                round_state["first_contact_pos"] = (float(a_pos["x"]), float(a_pos["y"]))
                            elif t_pos:
                                round_state["first_contact_pos"] = (float(t_pos["x"]), float(t_pos["y"]))
                        if aid in round_state["def_op_ids"] and 0.0 <= elapsed <= open_win:
                            round_state["op_0_20_dmg"] = True
                            round_state["op_0_20_kill"] = True
                        if tid in round_state["def_op_ids"] and 0.0 <= elapsed <= op_pun_win:
                            round_state["op_died_0_25"] = True

                elif et == "player-completed-plantBomb" and round_state is not None:
                    gid = str(round_state.get("game_id") or "")
                    mname = str(round_state.get("map") or "")
                    p_pos = (((ev.get("actor") or {}).get("state") or {}).get("game") or {}).get("position")
                    if p_pos and mname in maps_cfg:
                        px, py = float(p_pos["x"]), float(p_pos["y"])
                        round_state["plant_pos"] = (px, py)
                        sk, _ = nearest_site(px, py, maps_cfg[mname])
                        round_state["plant_site"] = sk
                        if gid in valid_game_ids and gid not in rolled_back:
                            plant_pts[mname].append((px, py))
                            walk_cells[mname].add((int(px // grid_cm), int(py // grid_cm)))

                elif et == "team-won-round" and round_state is not None:
                    w_tid = str((ev.get("actor") or {}).get("id") or "")
                    if w_tid == round_state["att_team_id"]:
                        round_state["winner_side"] = "attacker"
                    elif w_tid == round_state["def_team_id"]:
                        round_state["winner_side"] = "defender"
                    gid = str(round_state.get("game_id") or "")
                    if gid in valid_game_ids and gid not in rolled_back and gid not in merged_anomaly_games and round_state["winner_side"]:
                        # Finalize compact round summary (discard set() for clean pickle)
                        round_state["def_has_op"] = any(x["weapon"] == "operator" for x in round_state["def_ops"])
                        round_state["def_has_outlaw"] = any(x["weapon"] == "outlaw" for x in round_state["def_ops"])
                        round_state["def_has_sniper"] = bool(round_state["def_ops"])
                        round_state["def_op_primary"] = (
                            f"{round_state['def_ops'][0]['name']} ({round_state['def_ops'][0]['agent']})"
                            if round_state["def_ops"]
                            else None
                        )
                        round_state["def_op_weapon"] = (
                            round_state["def_ops"][0]["weapon"] if round_state["def_ops"] else "none"
                        )
                        del round_state["def_op_ids"]
                        del round_state["def_ops"]
                        # Compute anchor dominant site & neutral labels
                        mname = str(round_state.get("map") or "")
                        if round_state["freeze_anchors"] and mname in maps_cfg:
                            votes = Counter(a[0] for a in round_state["freeze_anchors"])
                            dom_site = votes.most_common(1)[0][0]
                            round_state["anchor_site"] = dom_site
                            round_state["anchor_sector"] = f"Site {dom_site}"
                        else:
                            round_state["anchor_site"] = None
                            round_state["anchor_sector"] = None
                        if round_state["first_contact_pos"] and mname in maps_cfg:
                            fcx, fcy = round_state["first_contact_pos"]
                            round_state["first_contact_sector"] = nearest_neutral_sector(fcx, fcy, maps_cfg[mname])
                            fc_site, _ = nearest_site(fcx, fcy, maps_cfg[mname])
                            round_state["first_contact_site"] = fc_site
                        else:
                            round_state["first_contact_sector"] = None
                            round_state["first_contact_site"] = None
                        rounds_out.append(round_state)
                    round_state = None

    # 3. Exact audit of in_grid:false timestamps against verified freezetime windows (Guard 6)
    win_lo, win_hi = economy["spatial_and_timing"]["in_grid_false_reset_window_sec"]
    for f_ts, f_ab, _ in supp_in_false:
        classified = False
        for ft_s, ft_e in freezetime_windows:
            dt = f_ts - ft_s
            if win_lo <= dt <= win_hi:
                hygiene["in_grid_false_scrubbed_reset"] += 1
                classified = True
                break
            if win_hi < dt <= (ft_e - ft_s) and f_ab in placeable_buy_abilities:
                hygiene["in_grid_false_kept_buyphase"] += 1
                classified = True
                break
        if not classified:
            hygiene["in_grid_false_excluded_other"] += 1

    # Filter out any rolled-back or merged-anomaly games that triggered late in the file
    clean_rounds = [
        r for r in rounds_out if r["game_id"] not in rolled_back and r["game_id"] not in merged_anomaly_games
    ]

    return {
        "sid": sid,
        "skipped": False,
        "hz": hz,
        "scheduled_start": scheduled_start,
        "hygiene": hygiene,
        "rounds": clean_rounds,
        "ballistic": ballistic_samples,
        "ability_counts": dict(ability_total_counts),
        "ability_speeds": {k: v for k, v in ability_speeds.items()},
        "op_players": {f"{k[0]}|{k[1]}|{k[2]}|{k[3]}|{k[4]}": v for k, v in op_player_counts.items()},
        "walk_cells": {k: list(v) for k, v in walk_cells.items()},
        "atk_freeze_cells": {k: list(v) for k, v in atk_freeze_cells.items()},
        "def_freeze_cells": {k: list(v) for k, v in def_freeze_cells.items()},
        "plant_pts": {k: v for k, v in plant_pts.items()},
    }
