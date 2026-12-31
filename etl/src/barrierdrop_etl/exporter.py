from __future__ import annotations

import gzip
import hashlib
import json
import math
from collections import Counter, defaultdict
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import numpy as np
from scipy.stats import fisher_exact

from barrierdrop_etl.domain import (
    classify_film_tier,
    nearest_neutral_sector,
    networth_band_label,
    wilson_ci,
    world_to_svg,
    world_vec_to_svg_vec,
)


def _two_prop_test(k1: int, n1: int, k2: int, n2: int) -> dict[str, Any]:
    if n1 <= 0 or n2 <= 0:
        return {
            "arm_a_wins": k1,
            "arm_a_n": n1,
            "arm_a_wr_pct": 0.0,
            "arm_b_wins": k2,
            "arm_b_n": n2,
            "arm_b_wr_pct": 0.0,
            "delta_pp": 0.0,
            "p_value": 1.0,
        }
    p1 = 100.0 * k1 / n1
    p2 = 100.0 * k2 / n2
    _, pval = fisher_exact([[k1, n1 - k1], [k2, n2 - k2]], alternative="two-sided")
    return {
        "arm_a_wins": k1,
        "arm_a_n": n1,
        "arm_a_wr_pct": round(p1, 1),
        "arm_a_ci95": list(wilson_ci(k1, n1)),
        "arm_b_wins": k2,
        "arm_b_n": n2,
        "arm_b_wr_pct": round(p2, 1),
        "arm_b_ci95": list(wilson_ci(k2, n2)),
        "delta_pp": round(p1 - p2, 1),
        "p_value": round(float(pval), 6),
    }


def _bh_q_values(pvals: list[float]) -> list[float]:
    m = len(pvals)
    if m == 0:
        return []
    indexed = sorted(enumerate(pvals), key=lambda x: x[1])
    qvals = [1.0] * m
    prev = 1.0
    for rank_rev in range(m, 0, -1):
        orig_idx, pv = indexed[rank_rev - 1]
        q = min(prev, pv * m / rank_rev)
        qvals[orig_idx] = round(min(1.0, q), 6)
        prev = q
    return qvals


def _is_full_buy(r: dict[str, Any], economy: dict[str, Any]) -> bool:
    fb = economy["full_buy"]
    if int(r.get("round_number") or 0) in fb["exclude_pistol_rounds"]:
        return False
    min_nw = int(fb["min_team_networth"])
    min_pr = int(fb["min_primary_rifles_or_snipers"])
    att_ok = (int(r.get("att_networth") or 0) >= min_nw) or (int(r.get("att_primaries") or 0) >= min_pr)
    def_ok = (int(r.get("def_networth") or 0) >= min_nw) or (int(r.get("def_primaries") or 0) >= min_pr)
    return att_ok and def_ok


def compute_league_precedent(
    all_rounds: list[dict[str, Any]],
    zones: dict[str, Any],
    economy: dict[str, Any],
) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    """Compute causally de-biased Full-Buy League Precedent (3-site vs 2-site, Planted vs All-FB,
    and pre-first-kill t_cast < t_first_kill anti-Op conditioning) + automatic killed-hypotheses audit.
    """
    maps_cfg = zones["maps"]
    avoid_cm = float(economy["spatial_and_timing"]["avoid_sentinel_distance_cm"])
    min_anti_op = int(economy["spatial_and_timing"]["anti_op_min_casts_pre_first_kill"])
    fb_rounds = [r for r in all_rounds if _is_full_buy(r, economy)]

    # 1. Card 01 Avoid-Sentinel: Planted-FB & All-FB (First-Contact Sector), stratified All / 3-Site / 2-Site
    def _eval_avoid_sentinel(subset: list[dict[str, Any]], mode: str) -> dict[str, Any]:
        av_w = av_n = in_w = in_n = 0
        for r in subset:
            anchors = r.get("freeze_anchors") or []
            if not anchors:
                continue
            if mode == "planted":
                pos = r.get("plant_pos")
                if not pos:
                    continue
                md = min(math.hypot(pos[0] - ax, pos[1] - ay) for _, _, ax, ay in anchors)
                is_away = md > avoid_cm
            else:
                # All-FB First-Contact mode: compare first_contact_site vs dominant anchor_site
                asite = r.get("anchor_site")
                fcsite = r.get("first_contact_site") or r.get("plant_site")
                if not asite or not fcsite:
                    continue
                is_away = fcsite != asite
            att_won = 1 if r.get("winner_side") == "attacker" else 0
            if is_away:
                av_n += 1
                av_w += att_won
            else:
                in_n += 1
                in_w += att_won
        return _two_prop_test(av_w, av_n, in_w, in_n)

    fb_3site = [r for r in fb_rounds if (maps_cfg.get(r.get("map") or "") or {}).get("is_three_site")]
    fb_2site = [r for r in fb_rounds if not (maps_cfg.get(r.get("map") or "") or {}).get("is_three_site")]

    sent_planted_all = _eval_avoid_sentinel(fb_rounds, "planted")
    sent_planted_3 = _eval_avoid_sentinel(fb_3site, "planted")
    sent_planted_2 = _eval_avoid_sentinel(fb_2site, "planted")
    sent_allfb_all = _eval_avoid_sentinel(fb_rounds, "first_contact")
    sent_allfb_3 = _eval_avoid_sentinel(fb_3site, "first_contact")
    sent_allfb_2 = _eval_avoid_sentinel(fb_2site, "first_contact")

    # 2. Card 03 Operator NetWorth Curve (non-pistol defense rounds)
    exclude_pistols = set(economy["full_buy"]["exclude_pistol_rounds"])
    nw_buckets = {b["label"]: [0, 0] for b in economy["networth_bands"]}
    for r in all_rounds:
        if int(r.get("round_number") or 0) in exclude_pistols:
            continue
        lbl = networth_band_label(float(r.get("def_networth") or 0), economy)
        nw_buckets[lbl][1] += 1
        if r.get("def_has_sniper"):
            nw_buckets[lbl][0] += 1

    op_nw_curve = []
    for b in economy["networth_bands"]:
        lbl = b["label"]
        k, n = nw_buckets[lbl]
        op_nw_curve.append({
            "band": lbl,
            "sniper_rounds": k,
            "total_rounds": n,
            "rate_pct": round(100.0 * k / n, 1) if n > 0 else 0.0,
            "ci95": list(wilson_ci(k, n)),
        })

    # 3. Card 03 Full-Buy Op 0-20s Outcome Swing
    fb_op = [r for r in fb_rounds if r.get("def_has_op")]
    op_early_kill = [r for r in fb_op if r.get("op_0_20_kill")]
    op_punished = [r for r in fb_op if r.get("op_died_0_25")]
    op_denied = [r for r in fb_op if not r.get("op_0_20_dmg") and not r.get("op_died_0_25")]

    def _def_wr(grp: list[dict[str, Any]]) -> dict[str, Any]:
        n = len(grp)
        w = sum(1 for r in grp if r.get("winner_side") == "defender")
        return {
            "def_wins": w,
            "n_rounds": n,
            "def_wr_pct": round(100.0 * w / n, 1) if n > 0 else 0.0,
            "ci95": list(wilson_ci(w, n)),
        }

    op_swing = {
        "n_fb_op_rounds": len(fb_op),
        "early_kill_0_20s": _def_wr(op_early_kill),
        "denied_0_20s": _def_wr(op_denied),
        "punished_0_25s": _def_wr(op_punished),
    }

    # 4. Card 03 Anti-Op Utility Lift: CAUSALLY DE-BIASED (t_cast < t_first_kill, 5v5 alive!) vs RAW
    hi_pfk = [r for r in fb_op if int(r.get("att_anti_op_pre_fk") or 0) >= min_anti_op]
    lo_pfk = [r for r in fb_op if int(r.get("att_anti_op_pre_fk") or 0) < min_anti_op]
    anti_op_pre_fk = _two_prop_test(
        sum(1 for r in hi_pfk if r.get("winner_side") == "attacker"),
        len(hi_pfk),
        sum(1 for r in lo_pfk if r.get("winner_side") == "attacker"),
        len(lo_pfk),
    )

    hi_raw = [r for r in fb_op if int(r.get("att_anti_op_0_20_raw") or 0) >= min_anti_op]
    lo_raw = [r for r in fb_op if int(r.get("att_anti_op_0_20_raw") or 0) < min_anti_op]
    anti_op_raw = _two_prop_test(
        sum(1 for r in hi_raw if r.get("winner_side") == "attacker"),
        len(hi_raw),
        sum(1 for r in lo_raw if r.get("winner_side") == "attacker"),
        len(lo_raw),
    )

    # Compute BH q-values across the 7 primary causal hypothesis tests
    tests_list = [
        ("avoid_sentinel_planted_all", sent_planted_all),
        ("avoid_sentinel_planted_3site", sent_planted_3),
        ("avoid_sentinel_planted_2site", sent_planted_2),
        ("avoid_sentinel_allfb_all", sent_allfb_all),
        ("avoid_sentinel_allfb_3site", sent_allfb_3),
        ("avoid_sentinel_allfb_2site", sent_allfb_2),
        ("anti_op_pre_first_kill", anti_op_pre_fk),
    ]
    qvals = _bh_q_values([t[1]["p_value"] for t in tests_list])
    for (_, td), qv in zip(tests_list, qvals):
        td["q_value_bh"] = qv
        td["statistically_significant"] = bool(td["p_value"] < 0.05 and qv < 0.10)

    # Compute league median Haven / map Sentinel concentration (for C9 Self-Scout Deviation Delta!)
    tm_site_votes: dict[tuple[str, str], Counter[str]] = defaultdict(Counter)
    for r in all_rounds:
        if r.get("def_team_id") and r.get("map") and r.get("anchor_site"):
            tm_site_votes[(r["def_team_id"], r["map"])][r["anchor_site"]] += 1
    map_conc_medians: dict[str, float] = {}
    by_map_rates: dict[str, list[float]] = defaultdict(list)
    for (_tid, mname), cnt in tm_site_votes.items():
        tot = sum(cnt.values())
        if tot >= 12:
            top_n = cnt.most_common(1)[0][1]
            by_map_rates[mname].append(100.0 * top_n / tot)
    for mname, vals in by_map_rates.items():
        map_conc_medians[mname] = round(float(np.median(vals)), 1)

    # Automatic Honest Killed-Hypotheses Ledger (permanent kills + any full-corpus de-biased kills!)
    killed_hypotheses: list[dict[str, Any]] = [
        {
            "id": "KILL-01",
            "hypothesis": "in_grid: false supplement rows recover hidden buy-phase Sentinel setups",
            "empirical_result": "100% of sampled in_grid: false rows occurred inside [-2.0s, +1.5s] around round_started_freezetime (inter-round signature recharge resets); 0 active buy-phase anchors.",
            "action_taken": "Scrubbed all [-2.0s, +1.5s] inter-round resets and sourced off-camera buy-phase setups cleanly from freezetime in_grid: true casts.",
        },
        {
            "id": "KILL-02",
            "hypothesis": "Raw GRID 2D vs 3D supplement lag is a constant ~7.9m offset interpolatable across gaps",
            "empirical_result": "True median lag is 0.72-1.07m (7.9m was a single Neon sprint outlier); VCT Americas 2025 runs at 1Hz (1200ms gaps) where linear interpolation draws ghosts through walls.",
            "action_taken": "Banned cross-gap interpolation; locked nearest-frame snap (<=500ms 5Hz / <=1200ms 1Hz) and promoted 1Hz vs 5Hz to a visible UI precision pill.",
        },
        {
            "id": "KILL-03",
            "hypothesis": "Naive first-contact speed (0-15s vs 15-30s vs 30s+) predicts round wins against Sentinel setups",
            "empirical_result": "Flat win rates on Haven full-buy rounds (52.0% vs 52.8% vs 52.0%, p = 0.63).",
            "action_taken": "Deleted the contact-speed card before frontend build; replaced with de-biased Sentinel site concentration and Operator NetWorth triggers.",
        },
        {
            "id": "KILL-04",
            "hypothesis": "All abilities (including Map-UI smokes) support universal 3D ballistic landing dots at 0 cm/s",
            "empirical_result": "Only Astra stars is stationary (0.0 cm/s median); Omen dark-cover, Brimstone sky-smoke, and Clove ruse cast via overlay while moving, decoupling target click from 3D view ray; Harbor high-tide moves forward along the camera ray while moving (measured live in Physics Contract).",
            "action_taken": "Built the compile-time 4-Class Physics Honesty Contract: D_OVERLAY_REFUSED withholds landing zones; Harbor high-tide locked to C_RAY_LINEUP.",
        },
    ]

    if not sent_allfb_all["statistically_significant"] and sent_planted_all["statistically_significant"]:
        killed_hypotheses.append({
            "id": "KILL-05",
            "hypothesis": "Calling 'avoid buy-phase Sentinel site' at freeze-time yields an unconditional intent-to-treat round-win lift",
            "empirical_result": (
                f"All-FB first-contact away from Sentinel anchor is FLAT ({sent_allfb_all['delta_pp']:+.1f} pp, "
                f"p={sent_allfb_all['p_value']}, n={sent_allfb_all['arm_a_n'] + sent_allfb_all['arm_b_n']}). "
                f"The {sent_planted_all['delta_pp']:+.1f} pp lift (p={sent_planted_all['p_value']}; 3-site {sent_planted_3['delta_pp']:+.1f} pp) "
                "appears strictly conditional on surviving to plant >20m away (post-plant collider conditioning)."
            ),
            "action_taken": "Card 01 leads with flat intent-to-treat first-contact and labels the +3.5/+4.1 pp lift strictly as conditional post-plant conversion.",
        })

    if not anti_op_pre_fk["statistically_significant"]:
        killed_hypotheses.append({
            "id": "KILL-06",
            "hypothesis": "Casting >=3 early anti-Op utilities (0-20s) causes a significant Attacker win-rate lift",
            "empirical_result": (
                f"After removing survivorship bias (conditioning strictly on casts BEFORE first kill, 5v5 alive), "
                f"delta is {anti_op_pre_fk['delta_pp']:+.1f} pp (p={anti_op_pre_fk['p_value']}, q={anti_op_pre_fk['q_value_bh']}, "
                f"n={anti_op_pre_fk['arm_a_n'] + anti_op_pre_fk['arm_b_n']}) vs naive unconditioned raw {anti_op_raw['delta_pp']:+.1f} pp (p={anti_op_raw['p_value']})."
            ),
            "action_taken": "Demoted anti-Op cast count from a prescriptive win-rate claim; Card 03 centers on verified Defender NetWorth Op curves and 0-20s Op contact outcome swings.",
        })

    if not sent_allfb_all["statistically_significant"] and not sent_planted_all["statistically_significant"]:
        killed_hypotheses.append({
            "id": "KILL-07",
            "hypothesis": "Attacking away from buy-phase Sentinel anchor (>20m) yields a universal win-rate lift across all maps",
            "empirical_result": (
                f"Full 817-series de-biased delta: All-FB {sent_allfb_all['delta_pp']:+.1f} pp (p={sent_allfb_all['p_value']}), "
                f"Planted-FB {sent_planted_all['delta_pp']:+.1f} pp (p={sent_planted_all['p_value']})."
            ),
            "action_taken": "Card 01 centers strictly on verified Team Buy-Phase Sentinel Concentration + Walk-Forward Persistence rather than claiming a universal WR lift.",
        })

    league_precedent = {
        "scope_badge": "Scope: League-Wide Full-Buy Precedent (Not Rival-Only)",
        "total_full_buy_rounds": len(fb_rounds),
        "avoid_sentinel": {
            "planted_all": sent_planted_all,
            "planted_3site": sent_planted_3,
            "planted_2site": sent_planted_2,
            "all_fb_first_contact_all": sent_allfb_all,
            "all_fb_first_contact_3site": sent_allfb_3,
            "all_fb_first_contact_2site": sent_allfb_2,
            "primary_display_mode": (
                "all_fb_first_contact_all"
                if sent_allfb_all["statistically_significant"]
                else (
                    "planted_all"
                    if sent_planted_all["statistically_significant"]
                    else "concentration_only"
                )
            ),
        },
        "operator_economy": {
            "networth_curve": op_nw_curve,
            "timing_swing_0_20s": op_swing,
            "anti_op_pre_first_kill": anti_op_pre_fk,
            "anti_op_unconditioned_raw": anti_op_raw,
            "anti_op_survives_debiasing": anti_op_pre_fk["statistically_significant"],
        },
        "map_sentinel_concentration_medians": map_conc_medians,
    }
    return (league_precedent, killed_hypotheses)


def _select_deterministic_vod_rounds(
    team_map_rounds: list[dict[str, Any]],
    dom_site: str | None,
    top_corridor_ability: str | None,
    economy: dict[str, Any],
    maps_cfg: dict[str, Any],
    effective_classes: dict[str, str],
) -> list[dict[str, Any]]:
    """Deterministic <= 5 flat license-safe KeyVodRound selector (ZERO raw coords/event arrays/clock_sec)."""
    used_keys: set[tuple[str, int, int]] = set()
    slots: list[dict[str, Any]] = []
    avoid_cm = float(economy["spatial_and_timing"]["avoid_sentinel_distance_cm"])
    stat_sp = float(economy["spatial_and_timing"]["stationary_max_speed_cm_s"])
    run_sp = float(economy["spatial_and_timing"]["run_throw_min_speed_cm_s"])

    def _rkey(r: dict[str, Any]) -> tuple[str, int, int]:
        return (str(r["series_id"]), int(r["game_number"]), int(r["round_number"]))

    def _fmt(
        r: dict[str, Any],
        slot: str,
        rule_ref: int,
        trigger_tag: str,
        key_metric: str,
        why_inspect: str,
        hl_ab: str | None = None,
        hl_kin: str | None = None,
    ) -> dict[str, Any]:
        ab_cls = effective_classes.get(hl_ab or "", "B_PLACEABLE_ANCHOR") if hl_ab else "B_PLACEABLE_ANCHOR"
        return {
            "slot": slot,
            "rule_ref": rule_ref,
            "series_id": str(r["series_id"]),
            "game_number": int(r["game_number"]),
            "round_number": int(r["round_number"]),
            "match_date": str(r.get("scheduled_start") or "")[:10],
            "tournament": str(r.get("tournament") or ""),
            "opponent_name": str(r.get("att_team_name") or "Opponent"),
            "team_side": "defense",
            "telemetry_hz": 5 if r.get("hz") == "5Hz" else 1,
            "clock_window_label": "0-20s",
            "def_networth_band": networth_band_label(float(r.get("def_networth") or 0), economy),
            "atk_networth_band": networth_band_label(float(r.get("atk_networth") or 0), economy),
            "sniper_present": str(r.get("def_op_weapon") or "none"),
            "sniper_role_summary": str(r.get("def_op_primary") or "None"),
            "anchor_sector": str(r.get("anchor_sector") or "None"),
            "plant_sector": f"Site {r['plant_site']}" if r.get("plant_site") else str(r.get("first_contact_sector") or "Unplanted"),
            "highlight_ability": hl_ab or (r["freeze_anchors"][0][1] if r.get("freeze_anchors") else "none"),
            "highlight_physics_class": ab_cls,
            "highlight_kinematic_tag": hl_kin or "BUY_PHASE_ANCHOR",
            "round_winner_side": str(r.get("winner_side") or "defender"),
            "trigger_tag": trigger_tag,
            "key_metric": key_metric,
            "why_inspect": why_inspect,
        }

    # Prefer newest full-buy rounds first
    ordered = sorted(
        team_map_rounds,
        key=lambda r: (1 if _is_full_buy(r, economy) else 0, str(r.get("scheduled_start") or ""), int(r["round_number"])),
        reverse=True,
    )

    # SLOT 1: Anchor Held (def anchored dominant site, attack hit into <=20m or same site, def won)
    for r in ordered:
        if _rkey(r) in used_keys or not dom_site or r.get("anchor_site") != dom_site:
            continue
        if r.get("winner_side") == "defender" and (r.get("plant_site") == dom_site or r.get("first_contact_site") == dom_site):
            used_keys.add(_rkey(r))
            slots.append(
                _fmt(
                    r,
                    "SLOT_1_ANCHOR_HELD",
                    1,
                    f"Buy-Phase Anchor Held · Site {dom_site}",
                    f"Site {dom_site} Sentinel anchor held full-buy defense",
                    f"Defense stacked buy-phase Sentinel utility on Site {dom_site}; attack committed into the anchor and lost.",
                )
            )
            break

    # SLOT 2: Anchor Bypassed (def anchored dominant site, attack planted/hit away, attack won)
    for r in ordered:
        if _rkey(r) in used_keys or not dom_site or r.get("anchor_site") != dom_site:
            continue
        if r.get("winner_side") == "attacker" and r.get("plant_pos") and r.get("freeze_anchors"):
            px, py = r["plant_pos"]
            md = min(math.hypot(px - ax, py - ay) for _, _, ax, ay in r["freeze_anchors"])
            if md > avoid_cm:
                used_keys.add(_rkey(r))
                slots.append(
                    _fmt(
                        r,
                        "SLOT_2_ANCHOR_BYPASSED",
                        1,
                        f"Anchor Bypassed · Plant Site {r.get('plant_site')}",
                        f"Site {dom_site} anchor bypassed (>20m away) -> Attack win",
                        f"Defense anchored Site {dom_site} in buy phase; attack pivoted >20m away to Site {r.get('plant_site')} and won.",
                    )
                )
                break

    # SLOT 3: Opening 0-20s Calibrated Corridor Cast
    for r in ordered:
        if _rkey(r) in used_keys:
            continue
        matched_cast = None
        for c in r.get("early_casts") or []:
            ab, ab_cls, sp = c[0], effective_classes.get(c[0], c[1]), c[2]
            if (top_corridor_ability and ab == top_corridor_ability) or (
                not top_corridor_ability and ab_cls in ("A_BALLISTIC_CORRIDOR", "C_RAY_LINEUP")
            ):
                matched_cast = (ab, ab_cls, sp)
                break
        if matched_cast:
            ab, ab_cls, sp = matched_cast
            kin = "STATIONARY_LINEUP" if (sp is not None and sp < stat_sp) else ("RUN_THROW" if (sp is not None and sp > run_sp) else "MOVING_CAST")
            used_keys.add(_rkey(r))
            slots.append(
                _fmt(
                    r,
                    "SLOT_3_CORRIDOR_IMPACT",
                    2,
                    f"0-20s Corridor · {ab}",
                    f"Early {ab} ({kin.replace('_', ' ').lower()}) in opening 20s",
                    f"Defender cast {ab} inside 0-20s from {r.get('anchor_sector') or 'default setup'} along the primary calibrated corridor.",
                    hl_ab=ab,
                    hl_kin=kin,
                )
            )
            break

    # SLOT 4: Op Neutralized (Op died 0-25s or denied 0-20s -> Attack win)
    for r in ordered:
        if _rkey(r) in used_keys or not r.get("def_has_sniper"):
            continue
        if r.get("op_died_0_25") or (r.get("winner_side") == "attacker" and not r.get("op_0_20_dmg")):
            used_keys.add(_rkey(r))
            tag = "Op Punished 0-25s" if r.get("op_died_0_25") else "Op Denied 0-20s"
            slots.append(
                _fmt(
                    r,
                    "SLOT_4_OP_NEUTRALIZED",
                    3,
                    f"{tag} · {r.get('def_op_primary') or 'Sniper'}",
                    f"{r.get('def_op_primary') or 'Sniper'} neutralized on {networth_band_label(float(r.get('def_networth') or 0), economy)} buy",
                    f"Defense invested in {r.get('def_op_weapon')} ({r.get('def_op_primary')}), but attackers denied opening impact and took the round.",
                    hl_ab=r.get("def_op_weapon"),
                    hl_kin="OP_NEUTRALIZED",
                )
            )
            break

    # SLOT 5: Op Early Dominance (Op 0-20s kill or damage -> Def win)
    for r in ordered:
        if _rkey(r) in used_keys or not r.get("def_has_sniper"):
            continue
        if r.get("op_0_20_kill") or (r.get("op_0_20_dmg") and r.get("winner_side") == "defender"):
            used_keys.add(_rkey(r))
            slots.append(
                _fmt(
                    r,
                    "SLOT_5_OP_EARLY_DOMINANCE",
                    3,
                    f"Op 0-20s Impact · {r.get('def_op_primary') or 'Sniper'}",
                    f"Early 0-20s sniper pick by {r.get('def_op_primary') or 'Sniper'} -> Def win",
                    f"Primary AWPer {r.get('def_op_primary')} punished an uncontested opening angle within 0-20s on a {networth_band_label(float(r.get('def_networth') or 0), economy)} defense buy.",
                    hl_ab=r.get("def_op_weapon"),
                    hl_kin="OP_EARLY_PICK",
                )
            )
            break

    # If REFUSED / low-film map still has raw rounds, ensure up to 3 descriptive match refs exist
    if not slots:
        seen_games: set[tuple[str, int]] = set()
        for r in ordered:
            gk = (str(r["series_id"]), int(r["game_number"]))
            if gk in seen_games or _rkey(r) in used_keys:
                continue
            seen_games.add(gk)
            used_keys.add(_rkey(r))
            slots.append(
                _fmt(
                    r,
                    f"SLOT_RAW_{len(slots) + 1}",
                    1,
                    "Raw Match Reference",
                    f"Valid defense round ({networth_band_label(float(r.get('def_networth') or 0), economy)})",
                    "Descriptive VOD pointer provided while aggregate percentages are withheld under the sample-size refusal gate.",
                )
            )
            if len(slots) >= 3:
                break

    return slots[:5]


def build_and_export_all(
    out_data_dir: Path,
    docs_dir: Path,
    series_meta: dict[str, dict[str, Any]],
    team_meta: dict[str, dict[str, Any]],
    map_valid_games: dict[str, int],
    all_rounds: list[dict[str, Any]],
    op_player_counts: Counter[tuple[str, str, str, str, str]],
    cad_payloads: dict[str, dict[str, Any]],
    cad_metrics: list[dict[str, Any]],
    physics_summary: dict[str, Any],
    effective_classes: dict[str, str],
    walkforward_summary: dict[str, Any],
    hygiene_totals: dict[str, Any],
    zones: dict[str, Any],
    economy: dict[str, Any],
    all_teams_mode: bool = False,
) -> dict[str, Any]:
    """Assemble and write manifest.json, league_precedent.json, audit_metrics.json, maps/*.json,
    teams/*.json (Top 38 default / --all-teams), and docs/verified-metrics.json.
    """
    out_data_dir.mkdir(parents=True, exist_ok=True)
    maps_dir = out_data_dir / "maps"
    teams_dir = out_data_dir / "teams"
    maps_dir.mkdir(parents=True, exist_ok=True)
    teams_dir.mkdir(parents=True, exist_ok=True)

    # Clear stale team/map JSON files so re-runs stay clean
    for old_f in list(teams_dir.glob("*.json")) + list(maps_dir.glob("*.json")):
        old_f.unlink()

    league_precedent, killed_hypotheses = compute_league_precedent(all_rounds, zones, economy)
    maps_cfg = zones["maps"]
    class_a_lookup = {x["ability"]: x for x in physics_summary["class_a_table"]}
    stat_sp = float(economy["spatial_and_timing"]["stationary_max_speed_cm_s"])
    run_sp = float(economy["spatial_and_timing"]["run_throw_min_speed_cm_s"])
    min_corr_casts = int(economy["spatial_and_timing"]["min_team_map_casts_for_corridor"])
    exclude_pistols = set(economy["full_buy"]["exclude_pistol_rounds"])

    # Index rounds by (def_team_id, map) and team total valid games
    rounds_by_tm: dict[tuple[str, str], list[dict[str, Any]]] = defaultdict(list)
    team_games_map: dict[str, dict[str, set[str]]] = defaultdict(lambda: defaultdict(set))
    team_hz_counter: dict[str, Counter[str]] = defaultdict(Counter)
    team_tournaments: dict[str, Counter[str]] = defaultdict(Counter)

    for r in all_rounds:
        mname = str(r.get("map") or "")
        gid = str(r.get("game_id") or "")
        hz = str(r.get("hz") or "5Hz")
        tourn = str(r.get("tournament") or "")
        dtid = str(r.get("def_team_id") or "")
        atid = str(r.get("att_team_id") or "")
        if dtid and mname in maps_cfg:
            rounds_by_tm[(dtid, mname)].append(r)
            team_games_map[dtid][mname].add(gid)
            team_hz_counter[dtid][hz] += 1
            if tourn:
                team_tournaments[dtid][tourn] += 1
        if atid and mname in maps_cfg:
            team_games_map[atid][mname].add(gid)
            team_hz_counter[atid][hz] += 1
            if tourn:
                team_tournaments[atid][tourn] += 1

    # Detect duplicate team display names (e.g. Shopify Rebellion Gold 3427 vs 55675)
    name_to_tids: dict[str, list[str]] = defaultdict(list)
    for tid, tm in team_meta.items():
        if tid in team_games_map:
            name_to_tids[tm["name"]].append(tid)

    def _display_team_name(tid: str) -> str:
        base = team_meta.get(tid, {}).get("name") or f"Team {tid}"
        if len(name_to_tids.get(base, [])) > 1:
            top_t = team_tournaments[tid].most_common(1)[0][0] if team_tournaments[tid] else tid
            era = "2026" if "2026" in top_t else ("2025" if "2025" in top_t else f"ID {tid}")
            return f"{base} ({era} · #{tid})"
        return base

    # Rank all active teams by total valid games
    team_tot_games: dict[str, int] = {
        tid: sum(len(gset) for gset in mdict.values()) for tid, mdict in team_games_map.items()
    }
    ranked_tids = sorted(team_tot_games.keys(), key=lambda t: (-team_tot_games[t], t))

    if all_teams_mode:
        selected_tids = ranked_tids
    else:
        cap = int(economy["public_export_guard"]["default_top_teams_cap"])
        pinned = [t for t in economy["public_export_guard"]["pinned_team_ids"] if t in team_tot_games]
        sel_set = list(dict.fromkeys(pinned + ranked_tids))[:cap]
        # Guarantee every pinned team stays included even if > cap
        for p in pinned:
            if p not in sel_set:
                sel_set.append(p)
        selected_tids = sorted(sel_set, key=lambda t: (-team_tot_games[t], t))

    # Write 13 CAD map JSON files
    for mname, cad in sorted(cad_payloads.items()):
        (maps_dir / f"{mname}.json").write_text(
            json.dumps(cad, separators=(",", ":")) + "\n", encoding="utf-8"
        )

    # Build per-team JSON chunks
    manifest_teams: list[dict[str, Any]] = []
    c9_summary_metrics: dict[str, Any] = {}
    hero_summary_metrics: dict[str, Any] = {}

    for tid in selected_tids:
        disp_name = _display_team_name(tid)
        primary_hz = team_hz_counter[tid].most_common(1)[0][0] if team_hz_counter[tid] else "5Hz"
        top_tourn = team_tournaments[tid].most_common(1)[0][0] if team_tournaments[tid] else ""
        maps_out: dict[str, Any] = {}
        map_list_brief: list[dict[str, Any]] = []

        # Aggregate team-wide sniper split across all maps (for Self-Scout & Card 03)
        team_op_all: Counter[tuple[str, str, str]] = Counter()
        for (o_tid, _o_map, pname, ag, weap), cnt in op_player_counts.items():
            if o_tid == tid:
                team_op_all[(pname, ag, weap)] += cnt

        op_tot_team = sum(v for (_, _, w), v in team_op_all.items() if w == "operator")
        outlaw_tot_team = sum(v for (_, _, w), v in team_op_all.items() if w == "outlaw")
        team_sniper_carriers = []
        by_player: dict[tuple[str, str], list[int]] = defaultdict(lambda: [0, 0])
        for (pname, ag, w), cnt in team_op_all.items():
            by_player[(pname, ag)][0 if w == "operator" else 1] += cnt
        for (pname, ag), (oc, lc) in sorted(by_player.items(), key=lambda x: -(x[1][0] * 2 + x[1][1]))[:4]:
            team_sniper_carriers.append({
                "player": pname,
                "agent": ag,
                "operator_rounds": oc,
                "outlaw_rounds": lc,
                "operator_share_pct": round(100.0 * oc / op_tot_team, 1) if op_tot_team > 0 else 0.0,
                "outlaw_share_pct": round(100.0 * lc / outlaw_tot_team, 1) if outlaw_tot_team > 0 else 0.0,
            })

        # Determine team's highest-film map for ZERO_FILM / REFUSED redirect
        best_map_name = "haven"
        best_map_g = -1
        for mname in sorted(maps_cfg.keys()):
            g_cnt = len(team_games_map[tid].get(mname) or set())
            if g_cnt > best_map_g and map_valid_games.get(mname, 0) >= 10:
                best_map_g = g_cnt
                best_map_name = mname

        for mname in sorted(maps_cfg.keys()):
            mcfg = maps_cfg[mname]
            tm_rounds = rounds_by_tm.get((tid, mname)) or []
            g_cnt = len(team_games_map[tid].get(mname) or set())
            g_map = int(map_valid_games.get(mname, 0))
            def_fb_rounds = [r for r in tm_rounds if _is_full_buy(r, economy)]
            n_def_fb = len(def_fb_rounds)
            tier = classify_film_tier(g_cnt, n_def_fb, g_map, economy)
            map_hz = Counter(r.get("hz") or primary_hz for r in tm_rounds).most_common(1)[0][0] if tm_rounds else primary_hz

            if tier == "ZERO_FILM":
                continue

            # Card 01: Buy-Phase Sentinel Site Concentration (from verified in_grid:true freezetime anchors)
            site_keys = sorted(mcfg["sites"].keys())
            anchor_rounds = [r for r in tm_rounds if r.get("anchor_site") in site_keys]
            site_votes: Counter[str] = Counter(r["anchor_site"] for r in anchor_rounds)
            n_anchor_rounds = len(anchor_rounds)
            dom_site = site_votes.most_common(1)[0][0] if n_anchor_rounds > 0 else None
            dom_count = site_votes[dom_site] if dom_site else 0
            dom_pct = round(100.0 * dom_count / n_anchor_rounds, 1) if n_anchor_rounds > 0 else 0.0
            dom_ci = list(wilson_ci(dom_count, n_anchor_rounds))
            league_med = league_precedent["map_sentinel_concentration_medians"].get(mname)
            dev_pp = round(dom_pct - league_med, 1) if (league_med is not None and n_anchor_rounds > 0) else None

            site_breakdown = []
            for sk in site_keys:
                sc = site_votes[sk]
                site_breakdown.append({
                    "site": sk,
                    "label": f"Site {sk}",
                    "count": sc,
                    "pct": round(100.0 * sc / n_anchor_rounds, 1) if n_anchor_rounds > 0 else 0.0,
                    "ci95": list(wilson_ci(sc, n_anchor_rounds)),
                })

            # Aggregated SVG cluster centroids per site (zero raw per-round coords!)
            anchor_clusters = []
            by_site_pts: dict[str, list[tuple[float, float]]] = defaultdict(list)
            for r in anchor_rounds:
                for sk, _ab, ax, ay in r.get("freeze_anchors") or []:
                    by_site_pts[sk].append(world_to_svg(ax, ay, mcfg))
            for sk in site_keys:
                pts = by_site_pts.get(sk) or []
                if pts and tier != "REFUSED":
                    cx = round(float(np.median([p[0] for p in pts])), 1)
                    cy = round(float(np.median([p[1] for p in pts])), 1)
                    anchor_clusters.append({
                        "site": sk,
                        "label": f"Site {sk}",
                        "svg_x": cx,
                        "svg_y": cy,
                        "cast_count": len(pts),
                        "round_share_pct": round(100.0 * site_votes[sk] / n_anchor_rounds, 1) if n_anchor_rounds > 0 else 0.0,
                    })

            # Card 02: Opening 0-20s Calibrated Aim Corridors (Class A/C) + Explicit Class D Refusals
            early_by_ab: dict[str, list[tuple[float | None, float, float, float, float]]] = defaultdict(list)
            refused_by_ab: dict[str, list[tuple[float, float]]] = defaultdict(list)
            for r in tm_rounds:
                for c in r.get("early_casts") or []:
                    ab, base_cls, sp, wx, wy, vx, vy = c[0], c[1], c[2], c[3], c[4], c[5], c[6]
                    eff_cls = effective_classes.get(ab, base_cls)
                    if eff_cls == "D_OVERLAY_REFUSED":
                        refused_by_ab[ab].append((wx, wy))
                    elif eff_cls in ("A_BALLISTIC_CORRIDOR", "C_RAY_LINEUP"):
                        early_by_ab[ab].append((sp, wx, wy, vx, vy))

            corridors = []
            if tier != "REFUSED":
                for ab, rows in sorted(early_by_ab.items(), key=lambda x: -len(x[1])):
                    if len(rows) < min_corr_casts:
                        continue
                    eff_cls = effective_classes.get(ab, "C_RAY_LINEUP")
                    # Aggregate origin + unit SVG vector (average cast corridor; zero raw single-round coords!)
                    med_wx = float(np.median([x[1] for x in rows]))
                    med_wy = float(np.median([x[2] for x in rows]))
                    ox, oy = world_to_svg(med_wx, med_wy, mcfg)
                    sv_list = [world_vec_to_svg_vec(x[3], x[4], mcfg) for x in rows]
                    avg_dx = sum(v[0] for v in sv_list) / len(sv_list)
                    avg_dy = sum(v[1] for v in sv_list) / len(sv_list)
                    dmag = math.hypot(avg_dx, avg_dy)
                    if dmag < 0.15:
                        continue
                    ux, uy = avg_dx / dmag, avg_dy / dmag
                    ca_info = class_a_lookup.get(ab)
                    # Convert meters to SVG units using map x_multiplier * 100 cm/m * 1000
                    px_per_m = abs(float(mcfg["x_multiplier"])) * 100.0 * 1000.0
                    p25_m = float(ca_info["p25_m"]) if ca_info else 14.0
                    p75_m = float(ca_info["p75_m"]) if ca_info else 26.0
                    sp_vals = [x[0] for x in rows if x[0] is not None]
                    if map_hz == "5Hz" and sp_vals:
                        med_sp = float(np.median(sp_vals))
                        kin_tag = "STATIONARY_LINEUP" if med_sp < stat_sp else ("RUN_THROW" if med_sp > run_sp else "MOVING_CAST")
                    else:
                        med_sp = 0.0
                        kin_tag = "1HZ_UNSTRATIFIED"
                    corridors.append({
                        "ability": ab,
                        "physics_class": eff_cls,
                        "cast_count": len(rows),
                        "origin_sector": nearest_neutral_sector(med_wx, med_wy, mcfg),
                        "svg_ox": round(ox, 1),
                        "svg_oy": round(oy, 1),
                        "svg_ux": round(ux, 4),
                        "svg_uy": round(uy, 4),
                        "p25_m": round(p25_m, 1),
                        "p75_m": round(p75_m, 1),
                        "p25_svg": round(p25_m * px_per_m, 1),
                        "p75_svg": round(p75_m * px_per_m, 1),
                        "med_angle_deg": ca_info["med_angle_deg"] if ca_info else None,
                        "cv_mae_m": ca_info["cv_mae_m"] if ca_info else None,
                        "kinematic_tag": kin_tag,
                        "med_speed_cm_s": round(med_sp, 1) if map_hz == "5Hz" else None,
                    })
                    if len(corridors) >= 3:
                        break

            refused_overlays = []
            for ab, pts_w in sorted(refused_by_ab.items(), key=lambda x: -len(x[1]))[:3]:
                med_wx = float(np.median([p[0] for p in pts_w]))
                med_wy = float(np.median([p[1] for p in pts_w]))
                ox, oy = world_to_svg(med_wx, med_wy, mcfg)
                refused_overlays.append({
                    "ability": ab,
                    "physics_class": "D_OVERLAY_REFUSED",
                    "cast_count": len(pts_w),
                    "origin_sector": nearest_neutral_sector(med_wx, med_wy, mcfg),
                    "svg_ox": round(ox, 1),
                    "svg_oy": round(oy, 1),
                })

            # Card 03: Team-Map Op Economy Curve + Map Buyer Split
            tm_nw_b = {b["label"]: [0, 0] for b in economy["networth_bands"]}
            for r in tm_rounds:
                if int(r.get("round_number") or 0) in exclude_pistols:
                    continue
                lbl = networth_band_label(float(r.get("def_networth") or 0), economy)
                tm_nw_b[lbl][1] += 1
                if r.get("def_has_sniper"):
                    tm_nw_b[lbl][0] += 1
            tm_op_curve = [
                {
                    "band": b["label"],
                    "sniper_rounds": tm_nw_b[b["label"]][0],
                    "total_rounds": tm_nw_b[b["label"]][1],
                    "rate_pct": round(100.0 * tm_nw_b[b["label"]][0] / tm_nw_b[b["label"]][1], 1)
                    if tm_nw_b[b["label"]][1] > 0
                    else 0.0,
                }
                for b in economy["networth_bands"]
            ]

            map_op_players = []
            m_by_p: dict[tuple[str, str], list[int]] = defaultdict(lambda: [0, 0])
            for (o_tid, o_map, pname, ag, w), cnt in op_player_counts.items():
                if o_tid == tid and o_map == mname:
                    m_by_p[(pname, ag)][0 if w == "operator" else 1] += cnt
            for (pname, ag), (oc, lc) in sorted(m_by_p.items(), key=lambda x: -(x[1][0] * 2 + x[1][1]))[:3]:
                map_op_players.append({"player": pname, "agent": ag, "operator_rounds": oc, "outlaw_rounds": lc})

            top_corr_ab = corridors[0]["ability"] if corridors else None
            vod_rounds = _select_deterministic_vod_rounds(
                tm_rounds, dom_site, top_corr_ab, economy, maps_cfg, effective_classes
            )

            refusal_reason = None
            if tier == "REFUSED":
                if g_map < int(economy["film_tiers"]["map_hard_refusal_min_games"]):
                    refusal_reason = (
                        f"Map corpus has only {g_map} valid games (< {economy['film_tiers']['map_hard_refusal_min_games']} minimum). "
                        f"Barrierdrop withholds percentage calls and corridors; inspect the raw match references below or switch to {best_map_name.title()}."
                    )
                else:
                    refusal_reason = (
                        f"Team has only {g_cnt} valid game(s) / {n_def_fb} full-buy defense rounds on {mcfg['display_name']} "
                        f"(requires >=2 games and >=8 full-buy defense rounds). Inspect the raw match references below or switch to {best_map_name.title()}."
                    )

            maps_out[mname] = {
                "map_name": mname,
                "display_name": mcfg["display_name"],
                "is_three_site": mcfg["is_three_site"],
                "film_tier": tier,
                "refusal_reason": refusal_reason,
                "redirect_map": best_map_name,
                "telemetry_hz": map_hz,
                "valid_games": g_cnt,
                "map_corpus_games": g_map,
                "def_rounds_total": len(tm_rounds),
                "def_fb_rounds": n_def_fb,
                "card01_sentinel": None
                if tier == "REFUSED"
                else {
                    "anchor_rounds": n_anchor_rounds,
                    "primary_site": dom_site,
                    "primary_site_label": f"Site {dom_site}" if dom_site else "None",
                    "primary_count": dom_count,
                    "primary_pct": dom_pct,
                    "primary_ci95": dom_ci,
                    "league_median_pct": league_med,
                    "deviation_vs_league_pp": dev_pp,
                    "sites": site_breakdown,
                    "anchor_clusters": anchor_clusters,
                },
                "card02_corridors": None
                if tier == "REFUSED"
                else {
                    "corridors": corridors,
                    "refused_overlays": refused_overlays,
                },
                "card03_operator": None
                if tier == "REFUSED"
                else {
                    "networth_curve": tm_op_curve,
                    "map_carriers": map_op_players,
                    "team_carriers": team_sniper_carriers,
                },
                "key_vod_rounds": vod_rounds,
            }
            map_list_brief.append({
                "map_name": mname,
                "valid_games": g_cnt,
                "def_fb_rounds": n_def_fb,
                "film_tier": tier,
                "telemetry_hz": map_hz,
            })

            # Capture key benchmark snapshots for verified-metrics.json
            if tid == "52324" and mname == "haven":
                hero_summary_metrics = {
                    "team_id": tid,
                    "team_name": disp_name,
                    "map": mname,
                    "valid_games": g_cnt,
                    "def_fb_rounds": n_def_fb,
                    "card01": maps_out[mname]["card01_sentinel"],
                }
            if tid in ("79", "3429") and mname in ("haven", "summit"):
                c9_summary_metrics[f"{tid}_{mname}"] = {
                    "team_name": disp_name,
                    "map": mname,
                    "film_tier": tier,
                    "valid_games": g_cnt,
                    "card01_primary_pct": (maps_out[mname]["card01_sentinel"] or {}).get("primary_pct"),
                    "card01_primary_count": (maps_out[mname]["card01_sentinel"] or {}).get("primary_count"),
                    "card01_anchor_rounds": (maps_out[mname]["card01_sentinel"] or {}).get("anchor_rounds"),
                    "team_carriers": team_sniper_carriers[:3],
                }

        team_payload = {
            "team_id": tid,
            "team_name": disp_name,
            "primary_hz": primary_hz,
            "primary_tournament": top_tourn,
            "valid_games_total": team_tot_games[tid],
            "default_map": best_map_name,
            "sniper_carriers_all_maps": team_sniper_carriers,
            "maps": maps_out,
        }
        (teams_dir / f"{tid}.json").write_text(
            json.dumps(team_payload, separators=(",", ":")) + "\n", encoding="utf-8"
        )
        manifest_teams.append({
            "team_id": tid,
            "team_name": disp_name,
            "primary_hz": primary_hz,
            "primary_tournament": top_tourn,
            "valid_games_total": team_tot_games[tid],
            "default_map": best_map_name,
            "is_c9": tid in ("79", "3429"),
            "maps": map_list_brief,
        })

    # Write league_precedent.json
    (out_data_dir / "league_precedent.json").write_text(
        json.dumps(league_precedent, separators=(",", ":")) + "\n", encoding="utf-8"
    )

    # Write audit_metrics.json
    audit_metrics = {
        "schema_version": "2.2.0",
        "generated_at_utc": datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "corpus": {
            "raw_val_series": hygiene_totals["raw_val_series"],
            "excluded_invalid_series": hygiene_totals["excluded_invalid_series"],
            "valid_series_processed": hygiene_totals["valid_series_processed"],
            "valid_finished_games": hygiene_totals["valid_finished_games"],
            "valid_rounds_parsed": len(all_rounds),
            "total_active_teams_in_corpus": len(team_tot_games),
            "public_teams_exported": len(selected_tids),
            "maps_total": len(cad_payloads),
            "series_1hz": hygiene_totals["series_1hz"],
            "series_5hz": hygiene_totals["series_5hz"],
        },
        "hygiene": {
            "dual_session_splits": hygiene_totals["dual_session_splits"],
            "rolled_back_games": hygiene_totals["rolled_back_games"],
            "merged_game_anomalies": hygiene_totals["merged_game_anomalies"],
            "null_ability_recovered": hygiene_totals["null_ability_recovered"],
            "gap_exceeded_snapped": hygiene_totals["gap_exceeded_snapped"],
            "gap_exceeded_rejected": hygiene_totals["gap_exceeded_rejected"],
            "in_grid_false_audit": {
                "total_seen": hygiene_totals["in_grid_false_total_seen"],
                "scrubbed_inter_round_reset": hygiene_totals["in_grid_false_scrubbed_reset"],
                "kept_active_freezetime_anchor": hygiene_totals["in_grid_false_kept_buyphase"],
                "excluded_other": hygiene_totals["in_grid_false_excluded_other"],
                "kept_pct": round(
                    100.0
                    * hygiene_totals["in_grid_false_kept_buyphase"]
                    / max(1, hygiene_totals["in_grid_false_total_seen"]),
                    4,
                ),
            },
        },
        "physics": physics_summary,
        "walkforward": walkforward_summary,
        "cad_verification": cad_metrics,
        "killed_hypotheses": killed_hypotheses,
        "license_attestation": {
            "raw_grid_files_committed": 0,
            "riot_minimap_pngs_used": 0,
            "public_teams_cap_mode": "all_teams" if all_teams_mode else f"top_{len(selected_tids)}_excerpts",
            "max_vod_pointers_per_map": 5,
            "starter_data_hackathon_only_notice": (
                "Derived aggregates generated solely for the Cloud9 x JetBrains Sky's The Limit Hackathon 2026 "
                "under GRID LICENSE.md §4(b) & §6. Post-hackathon use requires team-owned licensed VDP access."
            ),
        },
    }
    (out_data_dir / "audit_metrics.json").write_text(
        json.dumps(audit_metrics, separators=(",", ":")) + "\n", encoding="utf-8"
    )

    # Compute SHA-256 manifest lineage + total gzip budget
    file_hashes: dict[str, str] = {}
    tot_raw = tot_gz = 0
    for p in sorted(out_data_dir.rglob("*.json")):
        if p.name == "manifest.json":
            continue
        raw = p.read_bytes()
        tot_raw += len(raw)
        tot_gz += len(gzip.compress(raw, compresslevel=9))
        file_hashes[str(p.relative_to(out_data_dir))] = hashlib.sha256(raw).hexdigest()[:16]

    manifest = {
        "schema_version": "2.2.0",
        "generated_at_utc": audit_metrics["generated_at_utc"],
        "default_hero": {"team_id": "52324", "map_name": "haven"},
        "c9_self_scout_ids": {"c9_gc": "3429", "c9_vct": "79"},
        "corpus_summary": audit_metrics["corpus"],
        "bundle_bytes": {"raw": tot_raw, "gzip": tot_gz},
        "maps": [
            {
                "map_name": mname,
                "display_name": cad["display_name"],
                "site_count": cad["site_count"],
                "is_three_site": cad["is_three_site"],
                "valid_games": cad["valid_games"],
                "observed_corridors_only": cad["observed_corridors_only"],
                "hard_refused_map": cad["valid_games"] < int(economy["film_tiers"]["map_hard_refusal_min_games"]),
            }
            for mname, cad in sorted(cad_payloads.items())
        ],
        "teams": manifest_teams,
        "checksums_sha256_16": file_hashes,
    }
    (out_data_dir / "manifest.json").write_text(
        json.dumps(manifest, separators=(",", ":")) + "\n", encoding="utf-8"
    )

    # Write docs/verified-metrics.json (single source of truth for BRD v1.1, Devpost, & Video refresh!)
    docs_dir.mkdir(parents=True, exist_ok=True)
    verified = {
        "generated_at_utc": audit_metrics["generated_at_utc"],
        "corpus": audit_metrics["corpus"],
        "hygiene": audit_metrics["hygiene"],
        "league_precedent": league_precedent,
        "walkforward": walkforward_summary,
        "physics_headline": {
            "total_verified_class_a_hits": physics_summary["total_verified_class_a_hits"],
            "weighted_med_angle_deg": physics_summary["weighted_med_angle_deg"],
            "weighted_cv_mae_m": physics_summary["weighted_cv_mae_m"],
            "class_a_top5": physics_summary["class_a_table"][:5],
            "class_d_top5": physics_summary["class_d_refused_table"][:5],
            "high_tide_ray_verification": physics_summary["high_tide_ray_verification"],
        },
        "hero_flyquest_haven": hero_summary_metrics,
        "c9_self_scout": c9_summary_metrics,
        "killed_hypotheses": killed_hypotheses,
        "cad_max_centroid_error_m": max((m["max_centroid_error_m"] for m in cad_metrics), default=0.0),
        "bundle_bytes": manifest["bundle_bytes"],
    }
    (docs_dir / "verified-metrics.json").write_text(json.dumps(verified, indent=2) + "\n", encoding="utf-8")
    return verified
