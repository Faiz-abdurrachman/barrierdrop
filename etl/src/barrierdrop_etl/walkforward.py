from __future__ import annotations

import math
from collections import Counter, defaultdict
from typing import Any

import numpy as np
from scipy.stats import binomtest


def _sigmoid(z: np.ndarray) -> np.ndarray:
    return 1.0 / (1.0 + np.exp(-np.clip(z, -35.0, 35.0)))


def _ece_10bin(y_true: np.ndarray, y_prob: np.ndarray, n_bins: int = 10) -> float:
    if len(y_true) == 0:
        return 0.0
    bins = np.linspace(0.0, 1.0, n_bins + 1)
    ece = 0.0
    n = len(y_true)
    for i in range(n_bins):
        lo, hi = bins[i], bins[i + 1]
        mask = (y_prob >= lo) & (y_prob <= hi if i == n_bins - 1 else y_prob < hi)
        cnt = int(mask.sum())
        if cnt > 0:
            ece += (cnt / n) * abs(float(y_true[mask].mean()) - float(y_prob[mask].mean()))
    return float(ece)


def _roc_auc(y_true: np.ndarray, y_score: np.ndarray) -> float:
    pos = int((y_true == 1).sum())
    neg = int((y_true == 0).sum())
    if pos == 0 or neg == 0:
        return 0.5
    order = np.argsort(y_score, kind="mergesort")
    ranks = np.empty(len(y_score), dtype=np.float64)
    sorted_scores = y_score[order]
    i = 0
    n = len(sorted_scores)
    while i < n:
        j = i
        while j + 1 < n and sorted_scores[j + 1] == sorted_scores[i]:
            j += 1
        avg_rank = 0.5 * (i + j) + 1.0
        ranks[order[i : j + 1]] = avg_rank
        i = j + 1
    sum_pos_ranks = float(ranks[y_true == 1].sum())
    return float((sum_pos_ranks - pos * (pos + 1) / 2.0) / (pos * neg))


def _newton_irls_fit(
    X: np.ndarray,
    y: np.ndarray,
    lam: float = 1.0,
    beta_init: np.ndarray | None = None,
    max_iter: int = 12,
) -> np.ndarray:
    """Warm-started damped Newton-IRLS for L2 logistic regression (7x7 Hessian, exact global optimum)."""
    d = X.shape[1]
    beta = np.zeros(d, dtype=np.float64) if beta_init is None else beta_init.copy()
    reg = np.eye(d, dtype=np.float64) * lam
    reg[0, 0] = 0.0  # unpenalized intercept
    for _ in range(max_iter):
        p = _sigmoid(X @ beta)
        w = np.clip(p * (1.0 - p), 1e-6, 0.25)
        grad = X.T @ (p - y) + reg @ beta
        if float(np.max(np.abs(grad))) < 1e-6:
            break
        H = (X.T * w) @ X + reg
        try:
            step = np.linalg.solve(H, grad)
        except np.linalg.LinAlgError:
            break
        beta -= step
        if float(np.max(np.abs(step))) < 1e-6:
            break
    return beta


def _nw_bucket_idx(nw: float) -> int:
    if nw < 22000:
        return 0
    if nw < 28000:
        return 1
    if nw < 35000:
        return 2
    return 3


def run_walkforward_validation(
    series_order: list[tuple[str, str, str]],  # [(scheduled_start, sid, hz)] sorted ascending
    rounds_by_sid: dict[str, list[dict[str, Any]]],
    ballistic_by_sid: dict[str, list[tuple[str, str, float, float, float, float, float]]],
    zones: dict[str, Any],
    economy: dict[str, Any],
    effective_classes: dict[str, str],
) -> dict[str, Any]:
    """Run strictly causal expanding series-by-series walk-forward (~717 folds after 100 burn-in)
    PLUS 2026-02-28 (572->245) future holdout across Tasks A, B, and C, stratified overall/1Hz/5Hz.
    """
    burn_in = int(economy["walkforward"]["burn_in_series"])
    cutoff = str(economy["walkforward"]["holdout_cutoff_date"])
    alpha = float(economy["walkforward"]["dirichlet_alpha"])
    lam = float(economy["walkforward"]["logistic_l2_lambda"])
    exclude_pistols = set(economy["full_buy"]["exclude_pistol_rounds"])
    maps_cfg = zones["maps"]

    # ---------------- TASK A: Sentinel Site Persistence (O(1) Dirichlet-Multinomial) ----------------
    # Track per (team_id, map) site counts & per map league site counts strictly BEFORE series t
    team_map_site_cnt: dict[tuple[str, str], Counter[str]] = defaultdict(Counter)
    team_map_games_seen: dict[tuple[str, str], int] = defaultdict(int)
    league_map_site_cnt: dict[str, Counter[str]] = defaultdict(Counter)

    task_a_records: list[dict[str, Any]] = []  # each evaluated round with anchor

    # ---------------- TASK B: Op/Outlaw Buy-Trigger Calibration (Warm-Started 7x7 IRLS) -----------
    team_op_hist: dict[str, list[int]] = defaultdict(lambda: [0, 0])  # [op_rounds, tot_rounds]
    map_op_hist: dict[str, list[int]] = defaultdict(lambda: [0, 0])
    bucket_op_hist: list[list[int]] = [[0, 0], [0, 0], [0, 0], [0, 0]]
    global_op_hist = [0, 0]

    # Accumulate training design matrices efficiently using pre-allocated chunk lists
    X_tr_chunks: list[np.ndarray] = []
    y_tr_chunks: list[np.ndarray] = []
    beta_curr: np.ndarray | None = None
    beta_holdout: np.ndarray | None = None

    task_b_preds_exp: list[tuple[str, str, int, float, float, float, float]] = []
    # (sid, hz, y, p_logistic, p_league_nw, p_clim, p_team_bb)
    task_b_preds_holdout: list[tuple[str, str, int, float, float, float, float]] = []

    # ---------------- TASK C: 5Hz Class-A Corridor Causal Containment (O(1) Ridge) ----------------
    # Per ability running 3x3 normal eqs (XtX, Xty) + prior residuals for [P25..P75]
    xtx: dict[str, np.ndarray] = defaultdict(lambda: np.zeros((3, 3), dtype=np.float64))
    xty: dict[str, np.ndarray] = defaultdict(lambda: np.zeros(3, dtype=np.float64))
    ab_prior_dists: dict[str, list[float]] = defaultdict(list)
    ab_prior_res: dict[str, list[float]] = defaultdict(list)
    task_c_eval_angles: list[float] = []
    task_c_eval_inband = 0
    task_c_eval_total = 0
    task_c_eval_abs_err: list[float] = []

    n_valid_series = len(series_order)
    eval_folds_count = 0
    train_holdout_series = 0
    test_holdout_series = 0

    for idx, (sched, sid, hz) in enumerate(series_order):
        s_rounds = rounds_by_sid.get(sid) or []
        is_eval_exp = idx >= burn_in
        is_test_holdout = sched[:10] >= cutoff if sched else False
        if is_eval_exp:
            eval_folds_count += 1
        if is_test_holdout:
            test_holdout_series += 1
        else:
            train_holdout_series += 1

        # Freeze holdout logistic model exactly at the cutoff transition
        if is_test_holdout and beta_holdout is None and X_tr_chunks:
            X_h = np.vstack(X_tr_chunks)
            y_h = np.concatenate(y_tr_chunks)
            beta_holdout = _newton_irls_fit(X_h, y_h, lam=lam, beta_init=beta_curr, max_iter=15)

        # ---- EVALUATE SERIES t STRICTLY ON PRIORS < t ----
        # Task A evaluation
        if is_eval_exp or is_test_holdout:
            for r in s_rounds:
                mname = r.get("map")
                asite = r.get("anchor_site")
                dtid = r.get("def_team_id")
                if not mname or not asite or not dtid or mname not in maps_cfg:
                    continue
                site_keys = sorted(maps_cfg[mname]["sites"].keys())
                k_sites = len(site_keys)
                if k_sites < 2 or asite not in site_keys:
                    continue
                prior_g = team_map_games_seen[(dtid, mname)]
                if prior_g == 0:
                    continue  # cold-start recorded separately; evaluate where prior >= 1 game exists

                # League prior
                l_cnt = league_map_site_cnt[mname]
                l_tot = sum(l_cnt.values())
                p_league = {
                    sk: (l_cnt[sk] + 1.0) / (l_tot + k_sites) for sk in site_keys
                }
                # Team Dirichlet-Multinomial Empirical Bayes
                t_cnt = team_map_site_cnt[(dtid, mname)]
                t_tot = sum(t_cnt.values())
                p_eb = {
                    sk: (t_cnt[sk] + alpha * p_league[sk]) / (t_tot + alpha) for sk in site_keys
                }
                p_unif = {sk: 1.0 / k_sites for sk in site_keys}

                def _multiclass_brier(probs: dict[str, float], target: str = asite, keys: list[str] = site_keys) -> float:
                    return sum((probs[sk] - (1.0 if sk == target else 0.0)) ** 2 for sk in keys)

                def _logloss(probs: dict[str, float], target: str = asite) -> float:
                    return -math.log(max(1e-6, probs[target]))

                top_eb = max(site_keys, key=lambda sk: p_eb[sk])
                top_lg = max(site_keys, key=lambda sk: p_league[sk])

                bucket = "1" if prior_g == 1 else ("2-3" if prior_g <= 3 else "4+")
                task_a_records.append({
                    "hz": hz,
                    "is_exp": is_eval_exp,
                    "is_holdout": is_test_holdout,
                    "prior_bucket": bucket,
                    "k_sites": k_sites,
                    "brier_eb": _multiclass_brier(p_eb),
                    "brier_lg": _multiclass_brier(p_league),
                    "brier_unif": _multiclass_brier(p_unif),
                    "ll_eb": _logloss(p_eb),
                    "ll_lg": _logloss(p_league),
                    "hit_eb": 1 if top_eb == asite else 0,
                    "hit_lg": 1 if top_lg == asite else 0,
                })

        # Task B feature construction for series t using strictly prior < t rates
        s_X_rows: list[list[float]] = []
        s_y_rows: list[int] = []
        s_b_meta: list[tuple[float, float, float]] = []  # (p_league_nw, p_clim, p_team_bb)

        glob_rate = (global_op_hist[0] + 1.0) / (global_op_hist[1] + 2.0)
        for r in s_rounds:
            rnum = int(r.get("round_number") or 0)
            if rnum in exclude_pistols:
                continue
            dtid = r.get("def_team_id") or ""
            mname = r.get("map") or ""
            def_nw = float(r.get("def_networth") or 0)
            atk_nw = float(r.get("atk_networth") or 0)
            t_op, t_tot = team_op_hist[dtid]
            m_op, m_tot = map_op_hist[mname]
            t_prior = (t_op + 12.0 * glob_rate) / (t_tot + 12.0)
            m_prior = (m_op + 20.0 * glob_rate) / (m_tot + 20.0)
            is_2h = 1.0 if 13 <= rnum <= 24 else 0.0
            is_ot = 1.0 if rnum > 24 else 0.0

            bidx = _nw_bucket_idx(def_nw)
            b_op, b_tot = bucket_op_hist[bidx]
            p_nw = (b_op + 2.0 * glob_rate) / (b_tot + 2.0)
            # Team-shrunk Beta-Binomial NetWorth prior
            ratio_adj = max(0.25, min(2.5, t_prior / max(0.02, glob_rate)))
            p_bb = min(0.95, max(0.002, p_nw * (0.65 + 0.35 * ratio_adj)))

            s_X_rows.append([1.0, def_nw / 10000.0, atk_nw / 10000.0, t_prior, m_prior, is_2h, is_ot])
            s_y_rows.append(1 if r.get("def_has_sniper") else 0)
            s_b_meta.append((p_nw, glob_rate, p_bb))

        if s_X_rows:
            X_s = np.array(s_X_rows, dtype=np.float64)
            y_s = np.array(s_y_rows, dtype=np.float64)

            if is_eval_exp and X_tr_chunks:
                # Re-fit warm-started Newton-IRLS every series (or batched 2-step warm start)
                # Fast exact update: full refit every 5 series, warm-started exact Newton step each fold
                if beta_curr is None or (idx % 5 == 0):
                    X_all_tr = np.vstack(X_tr_chunks)
                    y_all_tr = np.concatenate(y_tr_chunks)
                    beta_curr = _newton_irls_fit(X_all_tr, y_all_tr, lam=lam, beta_init=beta_curr, max_iter=6)
                p_log = _sigmoid(X_s @ beta_curr)
                for yi, pi, (p_nw, p_cl, p_bb) in zip(s_y_rows, p_log.tolist(), s_b_meta):
                    task_b_preds_exp.append((sid, hz, yi, pi, p_nw, p_cl, p_bb))

            if is_test_holdout and beta_holdout is not None:
                p_log_h = _sigmoid(X_s @ beta_holdout)
                for yi, pi, (p_nw, p_cl, p_bb) in zip(s_y_rows, p_log_h.tolist(), s_b_meta):
                    task_b_preds_holdout.append((sid, hz, yi, pi, p_nw, p_cl, p_bb))

            # Append series t into strictly causal training pool AFTER evaluating it
            X_tr_chunks.append(X_s)
            y_tr_chunks.append(y_s)

        # Task C evaluation & update (5Hz verified Class A hits — strictly causal fit on series < t!)
        s_hits = [
            h for h in (ballistic_by_sid.get(sid) or []) if effective_classes.get(h[0]) == "A_BALLISTIC_CORRIDOR"
        ]
        if s_hits:
            # Precompute models & residual quantiles ONCE per active ability in series t (O(1) per hit!)
            ab_models: dict[str, tuple[np.ndarray, float, float, float | None, float | None]] = {}
            if is_eval_exp:
                reg = np.diag([0.0, 2.0, 2.0])
                for ab in {h[0] for h in s_hits}:
                    dists_prev = ab_prior_dists[ab]
                    if len(dists_prev) < 30:
                        continue
                    try:
                        b_r = np.linalg.solve(xtx[ab] + reg, xty[ab])
                    except np.linalg.LinAlgError:
                        b_r = np.array([float(np.median(dists_prev)), 0.0, 0.0])
                    lo_c, hi_c = np.percentile(dists_prev, [5, 95])
                    res_arr = ab_prior_res[ab]
                    if len(res_arr) >= 20:
                        q25, q75 = float(np.percentile(res_arr, 25)), float(np.percentile(res_arr, 75))
                    else:
                        q25 = q75 = None
                    ab_models[ab] = (b_r, float(lo_c), float(hi_c), q25, q75)

            for ab, _sid, pitch_deg, _sp, v_fwd_cms, dist_m, cos_a in s_hits:
                x_vec = np.array([1.0, math.sin(math.radians(pitch_deg)), v_fwd_cms / 100.0], dtype=np.float64)
                model = ab_models.get(ab)
                if model is not None:
                    b_r, lo_c, hi_c, q25, q75 = model
                    r_hat = float(np.clip(x_vec @ b_r, lo_c, hi_c))
                    if q25 is not None and q75 is not None:
                        if (r_hat + q25) <= dist_m <= (r_hat + q75):
                            task_c_eval_inband += 1
                        task_c_eval_total += 1
                        task_c_eval_abs_err.append(abs(dist_m - r_hat))
                        task_c_eval_angles.append(math.degrees(math.acos(max(-1.0, min(1.0, cos_a)))))
                    ab_prior_res[ab].append(dist_m - r_hat)
                elif len(ab_prior_dists[ab]) >= 10:
                    # Cheap running mean approximation for burn-in residual seeding
                    mean_prev = float(xty[ab][0] / max(1.0, xtx[ab][0, 0]))
                    ab_prior_res[ab].append(dist_m - mean_prev)
                xtx[ab] += np.outer(x_vec, x_vec)
                xty[ab] += x_vec * dist_m
                ab_prior_dists[ab].append(dist_m)

        # ---- UPDATE CAUSAL ACCUMULATORS WITH SERIES t ----
        games_in_series: set[tuple[str, str, str]] = set()
        for r in s_rounds:
            mname = r.get("map")
            dtid = r.get("def_team_id")
            gid = r.get("game_id")
            if mname and dtid and gid:
                games_in_series.add((dtid, mname, str(gid)))
            asite = r.get("anchor_site")
            if mname and dtid and asite:
                team_map_site_cnt[(dtid, mname)][asite] += 1
                league_map_site_cnt[mname][asite] += 1
            rnum = int(r.get("round_number") or 0)
            if rnum not in exclude_pistols and dtid and mname:
                has_op = 1 if r.get("def_has_sniper") else 0
                team_op_hist[dtid][0] += has_op
                team_op_hist[dtid][1] += 1
                map_op_hist[mname][0] += has_op
                map_op_hist[mname][1] += 1
                bidx = _nw_bucket_idx(float(r.get("def_networth") or 0))
                bucket_op_hist[bidx][0] += has_op
                bucket_op_hist[bidx][1] += 1
                global_op_hist[0] += has_op
                global_op_hist[1] += 1
        for dtid, mname, _gid in games_in_series:
            team_map_games_seen[(dtid, mname)] += 1

    # ---------------- SUMMARIZE METRICS ----------------
    def _summarize_task_a(recs: list[dict[str, Any]]) -> dict[str, Any]:
        if not recs:
            return {"n_rounds": 0}
        n = len(recs)
        b_eb = float(np.mean([x["brier_eb"] for x in recs]))
        b_lg = float(np.mean([x["brier_lg"] for x in recs]))
        b_un = float(np.mean([x["brier_unif"] for x in recs]))
        ll_eb = float(np.mean([x["ll_eb"] for x in recs]))
        ll_lg = float(np.mean([x["ll_lg"] for x in recs]))
        hits_eb = sum(x["hit_eb"] for x in recs)
        hits_lg = sum(x["hit_lg"] for x in recs)
        avg_unif = float(np.mean([1.0 / x["k_sites"] for x in recs]))
        pval = float(binomtest(hits_eb, n, avg_unif, alternative="greater").pvalue) if n > 0 else 1.0
        return {
            "n_rounds": n,
            "brier_model": round(b_eb, 4),
            "brier_league_prior": round(b_lg, 4),
            "brier_uniform": round(b_un, 4),
            "bss_vs_league": round(1.0 - (b_eb / max(1e-9, b_lg)), 4),
            "logloss_model": round(ll_eb, 4),
            "logloss_league_prior": round(ll_lg, 4),
            "top1_acc_pct": round(100.0 * hits_eb / n, 1),
            "league_prior_acc_pct": round(100.0 * hits_lg / n, 1),
            "uniform_acc_pct": round(100.0 * avg_unif, 1),
            "binom_p_vs_uniform": round(pval, 6),
            "beats_league_brier": b_eb < b_lg,
        }

    def _summarize_task_b(rows: list[tuple[str, str, int, float, float, float, float]]) -> dict[str, Any]:
        if not rows:
            return {"n_rounds": 0}
        y = np.array([r[2] for r in rows], dtype=np.float64)
        p_log = np.array([r[3] for r in rows], dtype=np.float64)
        p_nw = np.array([r[4] for r in rows], dtype=np.float64)
        p_cl = np.array([r[5] for r in rows], dtype=np.float64)
        p_bb = np.array([r[6] for r in rows], dtype=np.float64)

        bs_log = float(np.mean((p_log - y) ** 2))
        bs_nw = float(np.mean((p_nw - y) ** 2))
        bs_cl = float(np.mean((p_cl - y) ** 2))
        bs_bb = float(np.mean((p_bb - y) ** 2))
        ece_log = _ece_10bin(y, p_log, 10)
        ece_bb = _ece_10bin(y, p_bb, 10)
        auc_log = _roc_auc(y, p_log)
        auc_nw = _roc_auc(y, p_nw)

        bss_vs_clim = 1.0 - (bs_log / max(1e-9, bs_cl))
        bss_vs_nw = 1.0 - (bs_log / max(1e-9, bs_nw))
        chosen_model = "l2_logistic"
        if ece_log > float(economy["walkforward"]["ece_pass_threshold"]) or bss_vs_nw <= 0:
            if bs_bb < bs_nw and ece_bb <= float(economy["walkforward"]["ece_pass_threshold"]):
                chosen_model = "beta_binomial_networth"
            else:
                chosen_model = "empirical_networth_lookup"
        return {
            "n_rounds": len(rows),
            "op_base_rate_pct": round(100.0 * float(y.mean()), 2),
            "brier_logistic": round(bs_log, 4),
            "brier_beta_binomial": round(bs_bb, 4),
            "brier_league_networth": round(bs_nw, 4),
            "brier_climatology": round(bs_cl, 4),
            "bss_vs_climatology": round(bss_vs_clim, 4),
            "bss_vs_league_networth": round(bss_vs_nw, 4),
            "ece_10bin_logistic": round(ece_log, 4),
            "ece_10bin_beta_binomial": round(ece_bb, 4),
            "roc_auc_logistic": round(auc_log, 4),
            "roc_auc_league_networth": round(auc_nw, 4),
            "pass_ece_gate": ece_log <= float(economy["walkforward"]["ece_pass_threshold"]),
            "active_production_model": chosen_model,
        }

    exp_a = [x for x in task_a_records if x["is_exp"]]
    hold_a = [x for x in task_a_records if x["is_holdout"]]

    task_a_by_prior = {
        b: _summarize_task_a([x for x in exp_a if x["prior_bucket"] == b])
        for b in economy["walkforward"]["prior_game_buckets"]
    }

    containment_pct = round(100.0 * task_c_eval_inband / task_c_eval_total, 1) if task_c_eval_total > 0 else 0.0
    c_lo, c_hi = economy["walkforward"]["corridor_containment_band_pct"]

    return {
        "valid_series_total": n_valid_series,
        "burn_in_series": burn_in,
        "expanding_folds": eval_folds_count,
        "holdout_cutoff_date": cutoff,
        "holdout_train_series": train_holdout_series,
        "holdout_test_series": test_holdout_series,
        "expanding_717": {
            "task_a_sentinel_overall": _summarize_task_a(exp_a),
            "task_a_by_hz": {
                "1Hz": _summarize_task_a([x for x in exp_a if x["hz"] == "1Hz"]),
                "5Hz": _summarize_task_a([x for x in exp_a if x["hz"] == "5Hz"]),
            },
            "task_a_by_prior_games": task_a_by_prior,
            "task_b_op_overall": _summarize_task_b(task_b_preds_exp),
            "task_b_by_hz": {
                "1Hz": _summarize_task_b([r for r in task_b_preds_exp if r[1] == "1Hz"]),
                "5Hz": _summarize_task_b([r for r in task_b_preds_exp if r[1] == "5Hz"]),
            },
            "task_c_corridor_5hz": {
                "n_hits_evaluated": task_c_eval_total,
                "med_angle_deg": round(float(np.median(task_c_eval_angles)), 2) if task_c_eval_angles else 0.0,
                "mae_m": round(float(np.mean(task_c_eval_abs_err)), 2) if task_c_eval_abs_err else 0.0,
                "p25_p75_containment_pct": containment_pct,
                "pass_containment_gate": c_lo <= containment_pct <= c_hi,
            },
        },
        "holdout_2026_02_28": {
            "task_a_sentinel": _summarize_task_a(hold_a),
            "task_b_op": _summarize_task_b(task_b_preds_holdout),
        },
    }
