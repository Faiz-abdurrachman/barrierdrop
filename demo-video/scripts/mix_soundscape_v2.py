#!/usr/bin/env python3
"""Build dynamic sidechain-ducked BGM + onset-locked studio foley SFX bed for v2 Commercial Launch Film."""
from __future__ import annotations

import json
import pathlib
import subprocess
import tempfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
SFX_DIR = ASSETS / "sfx"
BGM_SRC = ROOT.parent / "web" / "public" / "audio" / "barrierdrop-theme.mp3"


def main() -> None:
    tl = json.loads((ROOT / "audio_timeline_v2.json").read_text(encoding="utf-8"))
    markers = json.loads((ROOT / "clip_markers_v2.json").read_text(encoding="utf-8"))
    total = float(tl["total_duration"])
    scenes = tl["scenes"]
    beats = {b["id"]: b for b in tl["beats"]}

    # Key structural timestamps (in absolute film seconds)
    barrier_drop_t = round(beats["s1_03"]["start"] - 0.18, 3)  # Right before "Coaches get ten minutes... Meet Barrierdrop"
    s2_start = float(scenes["s2"]["start"])
    s3_start = float(scenes["s3"]["start"])
    s4_start = float(scenes["s4"]["start"])
    s5_start = float(scenes["s5"]["start"])
    s5_jb_start = round(beats["s5_02"]["start"] - 0.25, 3)
    s6_start = float(scenes["s6"]["start"])

    # Exact onset-compensated foley schedule:
    # (filename, trim_start_sec, trim_dur_sec, target_film_time_sec, volume_linear, pan_lr_optional)
    # Note: measured onsets -> click/click-soft=0.05s, pop=0.11s, whoosh/whoosh-short=0.12s,
    # whoosh-cinematic=2.20s, error=0.60s, riser peak=3.47s, impact-bass-1=0.05s, impact-bass-2=0.02s.
    # Every hit targets visual_time + 0.033s (+1 frame: light arrives before sound).
    sfx_events: list[tuple[str, float, float, float, float]] = [
        # Scene 1: 9 hidden traps ignite -> Riser builds into Barrier Drop Bass Impact!
        ("pop.mp3", 0.09, 0.45, round(beats["s1_02"]["start"] + 0.38, 3), 0.22),
        ("riser.mp3", 1.72, 1.80, round(max(0.1, barrier_drop_t - 1.75), 3), 0.30),
        ("impact-bass-1.mp3", 0.03, 1.90, round(barrier_drop_t + 0.033, 3), 0.48),

        # Scene 2: Editorial Ivory Colour Flood + Selector Morph into Live App
        ("whoosh-short.mp3", 0.08, 0.48, round(s2_start + 0.033, 3), 0.30),
        ("whoosh.mp3", 0.08, 0.48, round(s3_start + 0.033, 3), 0.32),

        # Scene 4: Whip Smear into Cloud9 Self-Scout
        ("whoosh-short.mp3", 0.08, 0.48, round(s4_start + 0.033, 3), 0.30),

        # Scene 5: Dip Cut into Audit Evidence + Colour Flood into JetBrains Proof Bento
        ("whoosh.mp3", 0.08, 0.48, round(s5_start + 0.033, 3), 0.28),
        ("whoosh-short.mp3", 0.08, 0.48, round(s5_jb_start + 0.033, 3), 0.30),

        # Scene 6: Performed Brand Mark End Card landing
        ("impact-bass-2.mp3", 0.01, 2.40, round(s6_start + 0.22, 3), 0.42),
    ]

    # Attach frame-accurate cursor clicks & emotional cues directly from recorded live clip_markers_v2.json!
    # clip_v2_brief plays at 1.20x inside s3 (47.4s / 1.20 = 39.50s -> fits 40.42s scene cleanly with 2.8s Print Card payoff!)
    BRIEF_RATE = 1.20
    m_brief = markers.get("clip_v2_brief", {}).get("markers", {})
    click_keys_brief = [
        ("click_rule1", "click-soft.mp3", 0.26),
        ("click_pin", "pop.mp3", 0.22),
        ("click_rule2", "click.mp3", 0.26),
        ("click_refused_overlays", "click-soft.mp3", 0.22),
        ("click_rule3", "click-soft.mp3", 0.26),
        ("click_vod_drawer", "click.mp3", 0.24),
        ("click_guide", "click-soft.mp3", 0.22),
        ("click_export", "click.mp3", 0.26),
    ]
    for k, fname, vol in click_keys_brief:
        if k in m_brief:
            trim_s = 0.09 if fname == "pop.mp3" else 0.03
            t_scaled = m_brief[k] / BRIEF_RATE
            sfx_events.append((fname, trim_s, 0.34, round(s3_start + t_scaled + 0.033, 3), vol))

    # Print card carry-across glide near end of Scene 3 (37.55s into s3 -> 2.87s crisp hold)
    print_glide_t = round(s3_start + 37.55, 3)
    sfx_events.append(("whoosh-cinematic.mp3", 2.02, 1.35, print_glide_t, 0.26))

    # Scene 4: Summit Hard Refusal click + tactile refusal lock tone
    m_c9 = markers.get("clip_v2_selfscout", {}).get("markers", {})
    if "click_summit_refused" in m_c9:
        t_sum = round(s4_start + m_c9["click_summit_refused"] + 0.033, 3)
        sfx_events.append(("click.mp3", 0.03, 0.32, t_sum, 0.28))
        sfx_events.append(("error.mp3", 0.56, 0.90, round(t_sum + 0.16, 3), 0.24))

    # Scene 5: Audit tab clicks
    m_aud = markers.get("clip_v2_audit", {}).get("markers", {})
    for k in ("click_walkforward", "click_killed"):
        if k in m_aud:
            sfx_events.append(("click-soft.mp3", 0.03, 0.30, round(s5_start + m_aud[k] + 0.033, 3), 0.24))

    with tempfile.TemporaryDirectory(prefix="barrierdrop-mix-v2-") as td:
        tmp = pathlib.Path(td)

        # 1. Dynamic 2-stage BGM score:
        #    Stage A (0..barrier_drop_t): filtered minimal tension pulse
        #    Stage B (barrier_drop_t..total): full-spectrum bright tactical score, ending cleanly with smooth fade
        bgm_tension = tmp / "bgm_a.wav"
        bgm_open = tmp / "bgm_b.wav"
        bgm_full = tmp / "bgm_full.wav"

        # Start from Beat 1 (0.325s) so percussion/pulse sits on a real bar
        subprocess.run(
            [
                "ffmpeg", "-y", "-v", "error",
                "-stream_loop", "-1", "-ss", "0.325", "-i", str(BGM_SRC),
                "-t", f"{barrier_drop_t + 0.35:.3f}",
                "-af", f"highpass=f=80,lowpass=f=1350,volume=0.22,afade=t=in:st=0:d=0.8,afade=t=out:st={max(0.2, barrier_drop_t - 0.1):.3f}:d=0.45",
                "-ar", "48000", "-ac", "2", str(bgm_tension),
            ],
            check=True,
        )
        open_dur = round(total - barrier_drop_t, 3)
        fade_out_st = max(1.0, open_dur - 3.0)
        # Enter Stage B on a strong energetic bar of barrierdrop-theme.mp3 (~15.475s beat 25 -> strong groove!)
        subprocess.run(
            [
                "ffmpeg", "-y", "-v", "error",
                "-stream_loop", "-1", "-ss", "15.475", "-i", str(BGM_SRC),
                "-t", f"{open_dur:.3f}",
                "-af", f"highpass=f=55,lowpass=f=11500,volume=0.27,afade=t=in:st=0:d=0.25,afade=t=out:st={fade_out_st:.3f}:d=2.9",
                "-ar", "48000", "-ac", "2", str(bgm_open),
            ],
            check=True,
        )
        # Cross-layer Stage A + delayed Stage B into one seamless dynamic score
        bd_ms = int(round(barrier_drop_t * 1000))
        subprocess.run(
            [
                "ffmpeg", "-y", "-v", "error",
                "-i", str(bgm_tension), "-i", str(bgm_open),
                "-filter_complex", (
                    f"[1:a]adelay={bd_ms}|{bd_ms}[b];"
                    f"[0:a][b]amix=inputs=2:duration=longest:dropout_transition=0:normalize=0,"
                    f"atrim=0:{total:.3f},asetpts=PTS-STARTPTS[out]"
                ),
                "-map", "[out]", "-ar", "48000", "-ac", "2", str(bgm_full),
            ],
            check=True,
        )

        # 2. Sidechain-duck the BGM smoothly underneath voiceover_v2.mp3 so speech is razor-clear
        #    while music breathes gently up during pauses & swells cleanly on the End Card!
        bgm_ducked = tmp / "bgm_ducked.wav"
        vo_path = ASSETS / "voiceover_v2.mp3"
        subprocess.run(
            [
                "ffmpeg", "-y", "-v", "error",
                "-i", str(bgm_full), "-i", str(vo_path),
                "-filter_complex", (
                    "[0:a][1:a]sidechaincompress="
                    "threshold=0.025:ratio=4.2:attack=25:release=320:makeup=1.0:knee=4[ducked]"
                ),
                "-map", "[ducked]", "-ar", "48000", "-ac", "2", str(bgm_ducked),
            ],
            check=True,
        )

        # 3. Mix all onset-locked studio foley SFX onto one clean bus + combine with ducked BGM
        cmd = ["ffmpeg", "-y", "-v", "error", "-i", str(bgm_ducked)]
        flt_parts = []
        mix_labels = ["[0:a]"]
        for idx, (fname, ss, dur, at_t, vol) in enumerate(sfx_events, 1):
            if at_t < 0 or at_t >= total - 0.15:
                continue
            cmd.extend(["-ss", f"{ss:.3f}", "-t", f"{dur:.3f}", "-i", str(SFX_DIR / fname)])
            delay_ms = int(round(at_t * 1000))
            fade_d = min(0.08, dur * 0.25)
            fade_st = max(0.0, dur - fade_d)
            lbl = f"[s{idx}]"
            flt_parts.append(
                f"[{idx}:a]aformat=sample_rates=48000:channel_layouts=stereo,"
                f"volume={vol:.3f},afade=t=in:st=0:d=0.012,afade=t=out:st={fade_st:.3f}:d={fade_d:.3f},"
                f"adelay={delay_ms}|{delay_ms}{lbl}"
            )
            mix_labels.append(lbl)

        flt_parts.append(
            f"{''.join(mix_labels)}amix=inputs={len(mix_labels)}:duration=first:dropout_transition=0:normalize=0,"
            f"alimiter=limit=0.56:attack=5:release=60[bed]"
        )

        out_bed = ASSETS / "soundscape_v2.mp3"
        cmd.extend([
            "-filter_complex", ";".join(flt_parts),
            "-map", "[bed]", "-t", f"{total:.3f}",
            "-ar", "48000", "-ac", "2", "-b:a", "192k",
            str(out_bed),
        ])
        subprocess.run(cmd, check=True)

        # 4. Final broadcast stereo master summing voiceover + ducked score + onset-locked SFX
        #    with strict -15.0 LUFS integrated and -1.5 dBTP true-peak ceiling (zero clipping!)
        master_out = ASSETS / "master_v2.mp3"
        subprocess.run(
            [
                "ffmpeg", "-y", "-v", "error",
                "-i", str(vo_path), "-i", str(out_bed),
                "-filter_complex", (
                    "[0:a]volume=1.0[v];[1:a]volume=0.82[b];"
                    "[v][b]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,"
                    "alimiter=limit=0.84:attack=3:release=40,"
                    "loudnorm=I=-15.0:TP=-1.5:LRA=6,apad=pad_dur=0.35[m]"
                ),
                "-map", "[m]", "-t", f"{total + 0.08:.3f}",
                "-ar", "48000", "-ac", "2", "-b:a", "192k",
                str(master_out),
            ],
            check=True,
        )
        print(f"Mixed {len(sfx_events)} onset-locked studio SFX + dynamic sidechain BGM -> {out_bed.name} + {master_out.name} ({total:.2f}s)")


if __name__ == "__main__":
    main()
