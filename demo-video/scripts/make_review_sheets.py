#!/usr/bin/env python3
"""Build visual inspection contact sheets (1920px desktop + 360px mobile simulation) from a rendered MP4."""
from __future__ import annotations

import json
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
SNAPS = ROOT / "snapshots"
TIMELINE = json.loads((ROOT / "audio_timeline.json").read_text(encoding="utf-8"))


def grab_frame(mp4: pathlib.Path, ts: float, out_png: pathlib.Path) -> None:
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-ss",
            f"{ts:.3f}",
            "-i",
            str(mp4),
            "-frames:v",
            "1",
            str(out_png),
        ],
        check=True,
    )


def make_grid(images: list[pathlib.Path], out_jpg: pathlib.Path, cols: int, rows: int, tile_w: int, tile_h: int) -> None:
    inputs = []
    for img in images:
        inputs.extend(["-i", str(img)])
    scale_parts = [f"[{i}:v]scale={tile_w}:{tile_h}:flags=lanczos[v{i}]" for i in range(len(images))]
    stack_in = "".join(f"[v{i}]" for i in range(len(images)))
    layout_pts = []
    for idx in range(len(images)):
        r, c = divmod(idx, cols)
        layout_pts.append(f"{c * tile_w}_{r * tile_h}")
    flt = ";".join(scale_parts) + f";{stack_in}xstack=inputs={len(images)}:layout={'|'.join(layout_pts)}[out]"
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", flt, "-map", "[out]", "-q:v", "3", str(out_jpg)],
        check=True,
    )


def main() -> None:
    mp4 = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "out" / "barrierdrop-demo-2026.mp4"
    SNAPS.mkdir(parents=True, exist_ok=True)
    ch = TIMELINE["chapters"]

    # 12 strategic checkpoints spanning Frame 0, every chapter, punch-ins, modals, print card, Summit refusal, Audit, JetBrains ledger, and End Card Hold
    checkpoints = [
        ("00_cover_f0", 0.05),
        ("01_ch1_preloader", 4.8),
        ("02_ch1_hero_pills", 15.0),
        ("03_ch2_workflow", ch["ch2"]["start"] + 9.0),
        ("04_ch3_r1_zoom", ch["ch3"]["start"] + 8.5),
        ("05_ch3_r2_classd", ch["ch3"]["start"] + 23.0),
        ("06_ch3_guide_modal", ch["ch3"]["start"] + 40.5),
        ("07_ch3_print_card", ch["ch3"]["end"] - 1.5),
        ("08_ch4_c9_haven", ch["ch4"]["start"] + 5.0),
        ("09_ch4_summit_refused", ch["ch4"]["start"] + 16.5),
        ("10_ch4_audit_folds", ch["ch4"]["start"] + 33.5),
        ("11_ch5_jetbrains", ch["ch5"]["start"] + 7.5),
        ("12_ch5_endcard", TIMELINE["total_duration"] - 1.5),
    ]

    frame_paths: list[pathlib.Path] = []
    for name, ts in checkpoints:
        p = SNAPS / f"mp4_{name}.png"
        grab_frame(mp4, ts, p)
        frame_paths.append(p)

    # 12-tile deep contact sheet (4x3 at 640x360 per tile -> 2560x1080)
    make_grid(frame_paths[:12], SNAPS / "deep-contact-sheet.jpg", cols=4, rows=3, tile_w=640, tile_h=360)
    # 6-tile 360px phone legibility simulation (Frame 0, Workflow, Rule 01 zoom, Summit Refused, JetBrains Ledger, End Card)
    phone_picks = [frame_paths[0], frame_paths[3], frame_paths[4], frame_paths[9], frame_paths[11], frame_paths[12]]
    make_grid(phone_picks, SNAPS / "review-phone.jpg", cols=2, rows=3, tile_w=360, tile_h=202)
    # Copy exact Frame 0 as crisp 16:9 Devpost Cover Image!
    cover_out = ROOT.parent / "docs" / "devpost" / "cover-16x9.png"
    cover_out.parent.mkdir(parents=True, exist_ok=True)
    grab_frame(mp4, 0.0, cover_out)
    print("Generated deep-contact-sheet.jpg, review-phone.jpg, mp4_12_ch5_endcard.png, and docs/devpost/cover-16x9.png")


if __name__ == "__main__":
    main()
