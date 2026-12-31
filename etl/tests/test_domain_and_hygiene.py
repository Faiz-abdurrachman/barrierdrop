from __future__ import annotations

from barrierdrop_etl.domain import classify_film_tier, load_all_domain, networth_band_label, wilson_ci
from barrierdrop_etl.stream_worker import _resolve_supplement_pose


def test_canonical_4tier_film_and_summit_hard_refusal() -> None:
    _, economy, _ = load_all_domain()
    # Summit (n=3 corpus games) MUST be REFUSED even if Cloud9 GC has all 3 games!
    assert classify_film_tier(valid_games=3, def_fb_rounds=24, map_corpus_games=3, economy=economy) == "REFUSED"
    assert classify_film_tier(valid_games=0, def_fb_rounds=0, map_corpus_games=100, economy=economy) == "ZERO_FILM"
    assert classify_film_tier(valid_games=1, def_fb_rounds=10, map_corpus_games=100, economy=economy) == "REFUSED"
    assert classify_film_tier(valid_games=3, def_fb_rounds=7, map_corpus_games=100, economy=economy) == "REFUSED"
    assert classify_film_tier(valid_games=3, def_fb_rounds=12, map_corpus_games=100, economy=economy) == "LOW_FILM"
    assert classify_film_tier(valid_games=5, def_fb_rounds=20, map_corpus_games=100, economy=economy) == "MEDIUM_FILM"
    assert classify_film_tier(valid_games=8, def_fb_rounds=22, map_corpus_games=100, economy=economy) == "MEDIUM_FILM"
    assert classify_film_tier(valid_games=6, def_fb_rounds=30, map_corpus_games=100, economy=economy) == "HIGH_FILM"


def test_physics_enum_corrections_high_tide_and_overlays() -> None:
    _, _, agents = load_all_domain()
    ab = agents["abilities"]
    assert ab["high-tide"]["class"] == "C_RAY_LINEUP"
    for ov in ("stars", "dark-cover", "sky-smoke", "ruse", "nebula", "guided-salvo"):
        assert ab[ov]["class"] == "D_OVERLAY_REFUSED"
    for bp in ("trapwire", "alarmbot", "turret", "shear", "arc-rose"):
        assert ab[bp]["class"] == "B_PLACEABLE_ANCHOR"


def test_gap_exceeded_never_uses_interpolated_and_respects_hz_thresholds() -> None:
    _, economy, _ = load_all_domain()
    sr = {
        "quality": "gap_exceeded",
        "interpolated": {"position": {"x": 9999, "y": 9999, "z": 0}, "view": {"x": 1, "y": 0, "z": 0}, "velocity": {"x": 0, "y": 0, "z": 0}},
        "frame_before": {"offset_ms": -800, "position": {"x": 100, "y": 200, "z": 0}, "view": {"x": 1, "y": 0, "z": 0}, "velocity": {"x": 0, "y": 0, "z": 0}},
        "frame_after": {"offset_ms": 2000, "position": {"x": 300, "y": 400, "z": 0}, "view": {"x": 1, "y": 0, "z": 0}, "velocity": {"x": 0, "y": 0, "z": 0}},
    }
    # At 5Hz (500ms threshold), -800ms must be rejected!
    pos5, _, _, q5 = _resolve_supplement_pose(sr, "5Hz", economy)
    assert pos5 is None and q5 == "gap_rejected"
    # At 1Hz (1200ms threshold), -800ms snaps to frame_before (NEVER interpolated 9999)!
    pos1, _, _, q1 = _resolve_supplement_pose(sr, "1Hz", economy)
    assert pos1 is not None and pos1["x"] == 100 and q1 == "gap_snapped"


def test_networth_bands_and_wilson_ci() -> None:
    _, economy, _ = load_all_domain()
    assert networth_band_label(18000, economy) == "<$22k"
    assert networth_band_label(24500, economy) == "$22k-$28k"
    assert networth_band_label(31200, economy) == "$28k-$35k"
    assert networth_band_label(38000, economy) == "$35k+"
    lo, hi = wilson_ci(31, 35)
    assert 70.0 < lo < 88.6 < hi <= 100.0
