#!/usr/bin/env python3
"""Generate v2 Commercial Launch-Film narration via local Kokoro-82M ONNX + synced SRT + timeline JSON."""
from __future__ import annotations

import json
import pathlib
import subprocess
import tempfile

import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = pathlib.Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
OUT = ROOT / "out"
MODEL_PATH = pathlib.Path("/home/faiz/.cache/hyperframes/tts/models/kokoro-v1.0.onnx")
VOICES_PATH = pathlib.Path("/home/faiz/.cache/hyperframes/tts/voices/voices-v1.0.bin")

VOICE = "am_michael"
SPEED = 1.03

# 15 crisp, commercial-grade spoken beats (~233 words, ~115s total, strictly < 180s Devpost cap).
# show_caption=False on pure kinetic title/end-card scenes so typography IS the visual read (zero double-read clutter).
BEATS = [
    # Scene 1: The Blind Spot Hook (Pure Commercial Kinetic Opening + Barrier Split Reveal)
    ("s1_01", "s1", 0.50, False,
     "During VALORANT buy phase, broadcasts watch one player.",
     "During VALORANT buy phase, broadcasts watch 1 player."),
    ("s1_02", "s1", 0.30, False,
     "Nine others place Sentinel traps off-camera before the barrier drops.",
     "9 others place Sentinel traps off-camera before barrier drop."),
    ("s1_03", "s1", 0.55, False,
     "Coaches get ten minutes before stage. Meet Barrierdrop: 1,983 pro games distilled into three clear rules.",
     "Barrierdrop: 1,983 pro games distilled into 3 clear rules."),

    # Scene 2: The 3-Step Promise (Editorial Ivory Colour Flood -> Selector Morph)
    ("s2_01", "s2", 0.45, False,
     "No endless VOD scrubbing. Pick any rival and map.",
     "No endless VOD scrubbing. Pick any rival and map."),
    ("s2_02", "s2", 0.28, False,
     "Barrierdrop builds one stage-ready match brief in seconds.",
     "One stage-ready match brief in seconds."),

    # Scene 3: Live War-Table Showcase (/brief -> Retina Full-Bleed + 2x Isolated Hero Callouts)
    ("s3_01", "s3", 0.50, True,
     "Live on Haven, Rule One exposes FlyQuest Red right away: they leave Site A open 98.6 percent of defense rounds.",
     "Rule 01: Site A left un-anchored 98.6% (2 of 140 rounds)."),
    ("s3_02", "s3", 0.35, True,
     "Rule Two enforces strict physics: Sova and Breach plot verified 3D aim rays, while map-overlay smokes refuse fake landing dots.",
     "Rule 02: Verified 3D aim rays + Class D smoke refusal."),
    ("s3_03", "s3", 0.35, True,
     "Rule Three maps the Operator curve, climbing to 71.1 percent above 35k bank with a 36-point early swing.",
     "Rule 03: 71.1% Op rate at 35k+ bank · 36.3 pp early swing."),
    ("s3_04", "s3", 0.35, True,
     "Click any Key VOD round to copy its replay tag, or open the five-step Coach Guide.",
     "Key VOD replay tags + 5-step interactive Coach Guide."),
    ("s3_05", "s3", 0.35, True,
     "One click ships the brief to Discord, Markdown, or a clean one-page stage card.",
     "1-click Discord copy, Markdown (.md), or 1-page print card."),

    # Scene 4: Cloud9 Self-Scout & Hard Refusal Gate (/self-scout)
    ("s4_01", "s4", 0.48, True,
     "Flip inward with Cloud9 Self-Scout. On Haven, Cloud9 Game Changers stacks 91.4 percent of buy-phase traps on Site C.",
     "C9 Self-Scout: 91.4% Site C stack (+31.8 pp vs median)."),
    ("s4_02", "s4", 0.38, True,
     "Switch to Summit, with only three games. Instead of guessing on thin film, Barrierdrop refuses the brief and locks every percentage.",
     "Summit (3g < 10): Hard refusal gate locks thin percentages."),

    # Scene 5: Audit Evidence & JetBrains Engineering Proof (/audit -> Bento Proof)
    ("s5_01", "s5", 0.48, True,
     "Audit Evidence backs every claim live across 179,284 five-hertz hits, 717 chronological folds, and five hypotheses we disproved before shipping.",
     "Audit Lab: 179,284 5Hz hits · 717 folds · 5 killed hypotheses."),
    ("s5_02", "s5", 0.45, False,
     "Verified in WebStorm 2026.3.2 with zero inspection findings across 22 files, and 12 live edge checks passing in IntelliJ HTTP Client.",
     "WebStorm 2026.3.2: 0 findings (22 files) · ijhttp: 12/12 pass."),

    # Scene 6: Performed Brand Mark End Card
    ("s6_01", "s6", 0.55, False,
     "Barrierdrop. Three rules. Zero bluffing. Try the live War-Table now.",
     "Barrierdrop · Three rules. Zero bluffing. barrierdrop.faizzz.web.id"),
]


def probe_duration(path: pathlib.Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return float(out)


def fmt_srt_time(sec: float) -> str:
    ms = int(round(sec * 1000))
    h, ms = divmod(ms, 3600_000)
    m, ms = divmod(ms, 60_000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def main() -> None:
    ASSETS.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)

    kokoro = Kokoro(str(MODEL_PATH), str(VOICES_PATH))

    with tempfile.TemporaryDirectory(prefix="barrierdrop-vo-v2-") as td:
        tmp = pathlib.Path(td)
        beats = []
        for beat_id, scene, pre_gap, show_cap, text, caption in BEATS:
            raw_wav = tmp / f"{beat_id}_raw.wav"
            clean_wav = tmp / f"{beat_id}.wav"
            samples, sr = kokoro.create(text, voice=VOICE, speed=SPEED, lang="en-us")
            sf.write(str(raw_wav), samples, sr)

            subprocess.run(
                [
                    "ffmpeg", "-y", "-v", "error",
                    "-i", str(raw_wav),
                    "-af", (
                        "silenceremove=start_periods=1:start_duration=0.04:start_threshold=-45dB,"
                        "areverse,silenceremove=start_periods=1:start_duration=0.04:start_threshold=-45dB,"
                        "areverse,apad=pad_dur=0.07"
                    ),
                    "-ar", "48000", "-ac", "1",
                    str(clean_wav),
                ],
                check=True,
            )
            dur = probe_duration(clean_wav)
            beats.append({
                "id": beat_id,
                "scene": scene,
                "pre_gap": pre_gap,
                "show_caption": show_cap,
                "duration": round(dur, 3),
                "text": text,
                "caption": caption,
                "wav": str(clean_wav),
            })

        cursor = 0.0
        timeline = []
        concat_parts: list[pathlib.Path] = []
        for idx, b in enumerate(beats):
            gap = b["pre_gap"]
            if gap > 0:
                sil = tmp / f"sil_{idx:02d}.wav"
                subprocess.run(
                    [
                        "ffmpeg", "-y", "-v", "error",
                        "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono",
                        "-t", f"{gap:.3f}", str(sil),
                    ],
                    check=True,
                )
                concat_parts.append(sil)
                cursor += gap

            start_t = round(cursor, 3)
            end_t = round(cursor + b["duration"], 3)
            concat_parts.append(pathlib.Path(b["wav"]))
            timeline.append({
                "id": b["id"],
                "scene": b["scene"],
                "start": start_t,
                "end": end_t,
                "duration": b["duration"],
                "show_caption": b["show_caption"],
                "text": b["text"],
                "caption": b["caption"],
            })
            cursor = end_t

        # Clean dead-still brand mark hold (4.5s after final spoken word)
        tail_hold = 4.5
        tail_sil = tmp / "sil_tail.wav"
        subprocess.run(
            [
                "ffmpeg", "-y", "-v", "error",
                "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono",
                "-t", f"{tail_hold:.3f}", str(tail_sil),
            ],
            check=True,
        )
        concat_parts.append(tail_sil)
        total_duration = round(cursor + tail_hold, 3)

        list_file = tmp / "concat.txt"
        list_file.write_text(
            "\n".join(f"file '{p.as_posix()}'" for p in concat_parts) + "\n",
            encoding="utf-8",
        )
        raw_vo = tmp / "vo_concat.wav"
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(list_file), "-c", "copy", str(raw_vo)],
            check=True,
        )

        # Warm commercial broadcast vocal polish (clean HPF, subtle presence + body, gentle leveling, -15 LUFS target)
        vo_mp3 = ASSETS / "voiceover_v2.mp3"
        subprocess.run(
            [
                "ffmpeg", "-y", "-v", "error",
                "-i", str(raw_vo),
                "-af", (
                    "highpass=f=75,"
                    "equalizer=f=180:t=q:w=1.2:g=1.4,"
                    "equalizer=f=3100:t=q:w=1.3:g=1.8,"
                    "acompressor=threshold=-20dB:ratio=2.4:attack=8:release=110:makeup=2.0,"
                    "loudnorm=I=-15.5:TP=-1.5:LRA=6"
                ),
                "-ar", "48000", "-ac", "2", "-b:a", "192k",
                str(vo_mp3),
            ],
            check=True,
        )

    # Compute exact contiguous scene boundaries (latching transitions cleanly to scene starts)
    scene_order = ["s1", "s2", "s3", "s4", "s5", "s6"]
    scenes = {}
    for i, sc in enumerate(scene_order):
        sc_beats = [b for b in timeline if b["scene"] == sc]
        if i == 0:
            s_start = 0.0
        else:
            prev_last = [b for b in timeline if b["scene"] == scene_order[i - 1]][-1]
            s_start = round(prev_last["end"] + 0.16, 3)
        if i == len(scene_order) - 1:
            s_end = total_duration
        else:
            s_end = round(sc_beats[-1]["end"] + 0.16, 3)
        scenes[sc] = {
            "start": s_start,
            "end": s_end,
            "duration": round(s_end - s_start, 3),
        }

    word_count = sum(len(b["text"].split()) for b in timeline)
    out_data = {
        "version": "v2-commercial",
        "voice": VOICE,
        "speed": SPEED,
        "total_duration": total_duration,
        "word_count": word_count,
        "scenes": scenes,
        "beats": timeline,
    }
    (ROOT / "audio_timeline_v2.json").write_text(json.dumps(out_data, indent=2) + "\n", encoding="utf-8")

    # Full YouTube SRT covering all 15 spoken beats
    srt_lines = []
    for idx, b in enumerate(timeline, 1):
        srt_lines.append(f"{idx}\n{fmt_srt_time(b['start'])} --> {fmt_srt_time(b['end'])}\n{b['text']}\n")
    (OUT / "barrierdrop-demo-2026-v2.srt").write_text("\n".join(srt_lines), encoding="utf-8")

    print(f"Generated voiceover_v2.mp3: {total_duration:.2f}s ({word_count} words, ~{word_count / (total_duration / 60):.0f} WPM)")
    for sc, meta in scenes.items():
        print(f"  {sc}: {meta['start']:6.2f}s -> {meta['end']:6.2f}s (dur={meta['duration']:5.2f}s)")
    for b in timeline:
        print(f"    {b['id']}: {b['start']:6.2f}s -> {b['end']:6.2f}s ({b['duration']:4.2f}s) | {b['caption']}")


if __name__ == "__main__":
    main()
