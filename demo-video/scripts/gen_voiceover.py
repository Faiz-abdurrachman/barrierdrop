#!/usr/bin/env python3
"""Generate broadcast-grade segmented narration via local Kokoro-82M ONNX, synced captions, and audio timeline."""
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
BGM_SRC = ROOT.parent / "web" / "public" / "audio" / "barrierdrop-theme.mp3"
MODEL_PATH = pathlib.Path("/home/faiz/.cache/hyperframes/tts/models/kokoro-v1.0.onnx")
VOICES_PATH = pathlib.Path("/home/faiz/.cache/hyperframes/tts/voices/voices-v1.0.bin")

VOICE = "am_michael"
SPEED = 1.09

# 19 tight, stop-slop spoken beats across 5 broadcast chapters (target ~146-156s total, strictly < 180s Devpost max)
BEATS = [
    # Chapter 1: The Buy-Phase Blind Spot (~18.5s -> 2.4s Frame-0 cover + 15.93s clip_01_landing.mp4)
    ("ch1_01", "ch1", 0.85,
     "Watch any VALORANT broadcast during buy phase: the observer follows one player.",
     "Broadcasts watch 1 player during buy phase."),
    ("ch1_02", "ch1", 0.26,
     "Nine others drop Sentinel traps off-camera before the barrier falls.",
     "9 players place traps off-camera before drop."),
    ("ch1_03", "ch1", 0.30,
     "Coaches get ten minutes before stage. Barrierdrop distills 1,983 pro GRID games across 38 teams and 13 original 60-centimeter maps into one page.",
     "1,983 GRID pro games · 38 teams · 13 original 60cm maps."),

    # Chapter 2: 4-Step Coach Prep Flow (~13.5s -> animated architecture blueprint)
    ("ch2_01", "ch2", 0.45,
     "Here is the full prep loop in under two minutes.",
     "Full match prep loop in under 2 minutes."),
    ("ch2_02", "ch2", 0.24,
     "Lock your rival and map, then isolate three round-phase rules on the blueprint.",
     "01 Lock rival & map  ·  02 Isolate 3 round-phase rules."),
    ("ch2_03", "ch2", 0.24,
     "Verify real VOD rounds and sample gates, then export straight to Discord, Markdown, or a print card.",
     "03 Verify VODs & gates  ·  04 Export 1-page stage card."),

    # Chapter 3: Live War-Table Walkthrough (/brief -> ~53s matching 50.47s clip_02_brief.mp4 + 3.5s print card)
    ("ch3_01", "ch3", 0.45,
     "Live in production, let's scout FlyQuest Red on Haven at five hertz.",
     "Live app: FlyQuest Red · Haven (5Hz telemetry)."),
    ("ch3_02", "ch3", 0.26,
     "Rule One flags the tell: they stack Site B, leaving Site A open 98.6 percent of defense rounds.",
     "Rule 01: Site A un-anchored 98.6% (2 of 140 rounds)."),
    ("ch3_03", "ch3", 0.26,
     "Click the Round Clock or any anchor pin on the 60-centimeter map to inspect exact coordinates.",
     "Interactive Round Clock & 60cm pin telemetry."),
    ("ch3_04", "ch3", 0.26,
     "Rule Two enforces our physics contract: Sova and Breach plot directional rays, while map-overlay smokes like Omen refuse fake landing dots.",
     "Rule 02: Verified 3D rays + Class D smoke refusal."),
    ("ch3_05", "ch3", 0.26,
     "Rule Three tracks the Operator curve up to 71.1 percent at 35k bank, plus the 36-point early swing.",
     "Rule 03: 71.1% Op rate at 35k+ bank · 36.3 pp swing."),
    ("ch3_06", "ch3", 0.26,
     "Open any Key VOD Round to copy its replay tag, or launch our five-step Coach Guide for the visual map legend.",
     "Key VOD drawer + 5-step interactive Coach Guide."),
    ("ch3_07", "ch3", 0.26,
     "Ready for stage? Export to Discord, download Markdown, or print this ink-saver one-page landscape coach card.",
     "1-click Discord copy, .md export & 1-page print card."),

    # Chapter 4: Cloud9 Self-Scout, Hard Refusal & Audit Evidence (~35s -> 19.37s clip_03 + 17.73s clip_04)
    ("ch4_01", "ch4", 0.45,
     "Flip inward with Cloud9 Self-Scout. On Haven, Cloud9 Game Changers stacks 91.4 percent of buy-phase traps on Site C, 31.8 points above median.",
     "C9 Self-Scout: 91.4% Site C stack (+31.8 pp vs median)."),
    ("ch4_02", "ch4", 0.28,
     "Click Summit, with only three corpus games. Instead of bluffing thin film, Barrierdrop locks the entire brief to Refused, Observed Corridors Only.",
     "Summit (3g < 10): Hard refusal locks thin percentages."),
    ("ch4_03", "ch4", 0.34,
     "Audit Evidence proves the math live: 179,284 five-hertz hits at 6.65 degrees and 5.52-meter error, plus 717 chronological walk-forward folds.",
     "Audit Lab: 179,284 5Hz hits (6.65 deg, ±5.52m) + 717 folds."),
    ("ch4_04", "ch4", 0.26,
     "We also publish five killed hypotheses disproved before shipping, with zero raw GRID leaks.",
     "5 killed hypotheses published · 0 raw GRID leaks."),

    # Chapter 5: JetBrains Toolchain & Clean Close (~18s incl. 4.2s End Card hold)
    ("ch5_01", "ch5", 0.45,
     "Built with WebStorm 2026.3.2, driving headless inspections from ten CSS and TypeScript defects down to zero across 22 files, verified live with IntelliJ HTTP Client across 12 edge assertions.",
     "WebStorm 2026.3.2: 0 findings · ijhttp: 12/12 live pass."),
    ("ch5_02", "ch5", 0.38,
     "Barrierdrop: three rules, zero bluffing. Try the live War-Table now.",
     "Barrierdrop · barrierdrop.faizzz.web.id"),
]


def probe_duration(path: pathlib.Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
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


def synth_all(tmp_dir: pathlib.Path) -> list[dict]:
    kokoro = Kokoro(str(MODEL_PATH), str(VOICES_PATH))
    items = []
    for beat_id, chapter, pre_gap, text, caption in BEATS:
        raw_wav = tmp_dir / f"{beat_id}_raw.wav"
        clean_wav = tmp_dir / f"{beat_id}.wav"
        samples, sample_rate = kokoro.create(text, voice=VOICE, speed=SPEED, lang="en-us")
        sf.write(str(raw_wav), samples, sample_rate)

        # Trim leading/trailing dead air cleanly while preserving final consonants
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-v",
                "error",
                "-i",
                str(raw_wav),
                "-af",
                "silenceremove=start_periods=1:start_duration=0.04:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_duration=0.04:start_threshold=-45dB,areverse,apad=pad_dur=0.06",
                "-ar",
                "48000",
                "-ac",
                "1",
                str(clean_wav),
            ],
            check=True,
        )
        dur = probe_duration(clean_wav)
        items.append(
            {
                "id": beat_id,
                "chapter": chapter,
                "pre_gap": pre_gap,
                "duration": round(dur, 3),
                "text": text,
                "caption": caption,
                "wav": str(clean_wav),
            }
        )
    return items


def main() -> None:
    ASSETS.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory(prefix="barrierdrop-vo-") as td:
        tmp = pathlib.Path(td)
        beats = synth_all(tmp)

        cursor = 0.0
        timeline = []
        concat_parts: list[pathlib.Path] = []

        for idx, b in enumerate(beats):
            gap = b["pre_gap"]
            if gap > 0:
                sil = tmp / f"sil_{idx:02d}.wav"
                subprocess.run(
                    [
                        "ffmpeg",
                        "-y",
                        "-v",
                        "error",
                        "-f",
                        "lavfi",
                        "-i",
                        "anullsrc=r=48000:cl=mono",
                        "-t",
                        f"{gap:.3f}",
                        str(sil),
                    ],
                    check=True,
                )
                concat_parts.append(sil)
                cursor += gap

            start_t = round(cursor, 3)
            end_t = round(cursor + b["duration"], 3)
            concat_parts.append(pathlib.Path(b["wav"]))
            timeline.append(
                {
                    "id": b["id"],
                    "chapter": b["chapter"],
                    "start": start_t,
                    "end": end_t,
                    "duration": b["duration"],
                    "text": b["text"],
                    "caption": b["caption"],
                }
            )
            cursor = end_t

        # Hold 4.2s clean end card after final spoken word
        tail_hold = 4.2
        tail_sil = tmp / "sil_tail.wav"
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-v",
                "error",
                "-f",
                "lavfi",
                "-i",
                "anullsrc=r=48000:cl=mono",
                "-t",
                f"{tail_hold:.3f}",
                str(tail_sil),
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
            [
                "ffmpeg",
                "-y",
                "-v",
                "error",
                "-f",
                "concat",
                "-safe",
                "0",
                "-i",
                str(list_file),
                "-ar",
                "48000",
                "-ac",
                "2",
                str(raw_vo),
            ],
            check=True,
        )

        # Broadcast vocal polish + -14.8 LUFS target normalization (clean headroom for BGM mix)
        polished_vo = ASSETS / "voiceover.mp3"
        vo_filter = (
            "highpass=f=85,"
            "equalizer=f=150:t=q:w=1.2:g=1.4,"
            "equalizer=f=320:t=q:w=1.4:g=-2.0,"
            "equalizer=f=3400:t=q:w=1.2:g=1.8,"
            "acompressor=threshold=-22dB:ratio=2.4:attack=8:release=120:makeup=2,"
            "alimiter=limit=0.92,"
            "loudnorm=I=-14.8:TP=-1.5:LRA=8"
        )
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-v",
                "error",
                "-i",
                str(raw_vo),
                "-af",
                vo_filter,
                "-b:a",
                "192k",
                str(polished_vo),
            ],
            check=True,
        )

        # Prepare loopable ducked BGM bed (cleanly faded in/out, matching total_duration)
        bgm_bed = ASSETS / "bgm_bed.mp3"
        fade_out_start = max(1.0, total_duration - 3.2)
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-v",
                "error",
                "-stream_loop",
                "-1",
                "-i",
                str(BGM_SRC),
                "-t",
                f"{total_duration:.3f}",
                "-af",
                f"highpass=f=70,lowpass=f=7500,volume=0.105,afade=t=in:st=0:d=1.4,afade=t=out:st={fade_out_start:.3f}:d=3.0",
                "-ar",
                "48000",
                "-ac",
                "2",
                "-b:a",
                "160k",
                str(bgm_bed),
            ],
            check=True,
        )

        # Seamless chapter boundaries (cut cleanly 0.25s before next chapter's first beat)
        chapters: dict[str, dict[str, float]] = {}
        for item in timeline:
            ch = item["chapter"]
            if ch not in chapters:
                chapters[ch] = {"start": item["start"], "end": item["end"]}
            else:
                chapters[ch]["end"] = item["end"]

        ch_order = ["ch1", "ch2", "ch3", "ch4", "ch5"]
        ch_ranges: dict[str, dict[str, float]] = {}
        for idx, ch in enumerate(ch_order):
            c_start = 0.0 if idx == 0 else round(chapters[ch]["start"] - 0.25, 3)
            if idx < len(ch_order) - 1:
                next_ch = ch_order[idx + 1]
                c_end = round(chapters[next_ch]["start"] - 0.25, 3)
            else:
                c_end = total_duration
            ch_ranges[ch] = {
                "start": c_start,
                "end": c_end,
                "duration": round(c_end - c_start, 3),
            }

        payload = {
            "voice": VOICE,
            "speed": SPEED,
            "total_duration": total_duration,
            "word_count": sum(len(b["text"].split()) for b in timeline),
            "chapters": ch_ranges,
            "beats": timeline,
        }
        (ROOT / "audio_timeline.json").write_text(
            json.dumps(payload, indent=2) + "\n", encoding="utf-8"
        )

        # Export synced manual SRT subtitles (for clean YouTube upload)
        srt_lines = []
        for idx, b in enumerate(timeline, 1):
            srt_lines.append(str(idx))
            srt_lines.append(f"{fmt_srt_time(b['start'])} --> {fmt_srt_time(b['end'])}")
            srt_lines.append(b["caption"])
            srt_lines.append("")
        (OUT / "barrierdrop-demo-2026.srt").write_text(
            "\n".join(srt_lines), encoding="utf-8"
        )

        print(json.dumps({"total_duration": total_duration, "word_count": payload["word_count"], "chapters": ch_ranges}, indent=2))


if __name__ == "__main__":
    main()
