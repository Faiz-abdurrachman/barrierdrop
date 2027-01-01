#!/usr/bin/env python3
"""Build v2 commercial review contact sheets (12-tile desktop + 6-tile 360px phone + Frame 0 & End Card stills)."""
from __future__ import annotations

import json
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
SNAPS = ROOT / "snapshots"


def grab(mp4: pathlib.Path, ts: float, out_png: pathlib.Path) -> None:
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-ss", f"{ts:.3f}", "-i", str(mp4), "-frames:v", "1", str(out_png)],
        check=True,
    )


def make_grid(images: list[pathlib.Path], out_jpg: pathlib.Path, cols: int, tile_w: int, tile_h: int) -> None:
    inputs: list[str] = []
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
    tl = json.loads((ROOT / "audio_timeline_v2.json").read_text(encoding="utf-8"))
    sc = tl["scenes"]
    beats = {b["id"]: b for b in tl["beats"]}
    total = float(tl["total_duration"])

    SNAPS.mkdir(parents=True, exist_ok=True)
    checkpoints = [
        ("v2_00_f0_hook", 0.05),
        ("v2_01_s1_9traps", beats["s1_02"]["start"] + 1.8),
        ("v2_02_s1_brand", beats["s1_03"]["start"] + 4.5),
        ("v2_03_s2_ivory", sc["s2"]["start"] + 3.2),
        ("v2_04_s2_pill", beats["s2_02"]["start"] + 1.5),
        ("v2_05_s3_r1", beats["s3_01"]["start"] + 4.0),
        ("v2_06_s3_r2", beats["s3_02"]["start"] + 4.5),
        ("v2_07_s3_r3", beats["s3_03"]["start"] + 4.0),
        ("v2_08_s3_print", sc["s3"]["end"] - 1.6),
        ("v2_09_s4_c9", beats["s4_01"]["start"] + 3.5),
        ("v2_10_s4_summit", beats["s4_02"]["start"] + 4.2),
        ("v2_11_s5_audit", beats["s5_01"]["start"] + 5.0),
        ("v2_12_s5_jb", beats["s5_02"]["start"] + 7.2),
        ("v2_13_s6_endcard", total - 1.8),
    ]

    paths: list[pathlib.Path] = []
    for name, ts in checkpoints:
        p = SNAPS / f"{name}.png"
        grab(mp4, ts, p)
        paths.append(p)

    # 12-tile main inspection sheet (skipping 04 pill & 11 audit -> inspect all 14 across 2 sheets or 4x3 + endcard)
    sheet12 = [paths[0], paths[1], paths[2], paths[3], paths[5], paths[6], paths[7], paths[8], paths[9], paths[10], paths[12], paths[13]]
    make_grid(sheet12, SNAPS / "deep-contact-sheet-v2.jpg", cols=4, tile_w=640, tile_h=360)

    # 6-tile 360px phone legibility check
    phone6 = [paths[0], paths[2], paths[3], paths[5], paths[10], paths[13]]
    make_grid(phone6, SNAPS / "review-phone-v2.jpg", cols=2, tile_w=360, tile_h=202)

    print("Generated deep-contact-sheet-v2.jpg, review-phone-v2.jpg, and v2_13_s6_endcard.png")


if __name__ == "__main__":
    main()
