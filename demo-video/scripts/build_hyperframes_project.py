#!/usr/bin/env python3
"""Build deterministic 1920x1080 30fps HyperFrames broadcast demo project from audio_timeline.json."""
from __future__ import annotations

import html
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
COMPS = ROOT / "compositions"
TIMELINE_PATH = ROOT / "audio_timeline.json"

FONT_FACE_CSS = """
    @font-face {
      font-family: 'Outfit';
      src: url('assets/fonts/outfit-700.woff2') format('woff2');
      font-weight: 700;
      font-style: normal;
    }
    @font-face {
      font-family: 'Outfit';
      src: url('assets/fonts/outfit-800.woff2') format('woff2');
      font-weight: 800;
      font-style: normal;
    }
    @font-face {
      font-family: 'Archivo';
      src: url('assets/fonts/archivo-500.woff2') format('woff2');
      font-weight: 500;
      font-style: normal;
    }
    @font-face {
      font-family: 'Archivo';
      src: url('assets/fonts/archivo-600.woff2') format('woff2');
      font-weight: 600;
      font-style: normal;
    }
    @font-face {
      font-family: 'Archivo';
      src: url('assets/fonts/archivo-700.woff2') format('woff2');
      font-weight: 700;
      font-style: normal;
    }
    @font-face {
      font-family: 'JetBrains Mono';
      src: url('assets/fonts/jbmono-600.woff2') format('woff2');
      font-weight: 600;
      font-style: normal;
    }
    @font-face {
      font-family: 'JetBrains Mono';
      src: url('assets/fonts/jbmono-700.woff2') format('woff2');
      font-weight: 700;
      font-style: normal;
    }
"""

CREST_SVG = """<svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
  <path d="M20 2 L35 9.5 L35 26.5 L20 38 L5 26.5 L5 9.5 Z" fill="#071618" stroke="#4FD1A5" stroke-width="2" stroke-linejoin="miter"/>
  <path d="M9.5 12.5 L17.5 12.5 L15.5 27.5 L9.5 23.5 Z" fill="#F3F0E8"/>
  <path d="M23 12.5 L30.5 12.5 L30.5 19.5 L21.5 19.5 Z" fill="#F3F0E8"/>
  <path d="M22.5 22 L30.5 22 L30.5 24 L23.5 29.5 L21 27.5 Z" fill="#C92A32"/>
  <path d="M19.5 6.5 L22.5 6.5 L19.2 31.5 L16.2 28.8 Z" fill="#4FD1A5"/>
  <path d="M14.5 28.5 L18.5 34 L22.8 29.5 L19 30.8 Z" fill="#4FD1A5"/>
</svg>"""


def clamp_pan(x: float, y: float, scale: float, width: float = 1600.0, height: float = 900.0) -> tuple[float, float]:
    """Mathematically clamp pan offsets inside zoomed viewport bounds to guarantee 0 blank-edge bleed."""
    max_x = max(0.0, (scale - 1.0) * width / 2.0 - 6.0)
    max_y = max(0.0, (scale - 1.0) * height / 2.0 - 6.0)
    cx = max(-max_x, min(max_x, x))
    cy = max(-max_y, min(max_y, y))
    return round(cx, 1), round(cy, 1)


def beat_map(data: dict) -> dict[str, dict]:
    return {b["id"]: b for b in data["beats"]}


def write_index(data: dict) -> None:
    total = data["total_duration"]
    ch = data["chapters"]
    content = f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <title>Barrierdrop - Cloud9 x JetBrains Sky's The Limit 2026 Demo</title>
    <script src="assets/gsap.min.js"></script>
    <style>
{FONT_FACE_CSS}
      * {{
        margin: 0;
        padding: 0;
        box-sizing: border-box;
      }}
      html,
      body {{
        width: 1920px;
        height: 1080px;
        overflow: hidden;
        background: #061012;
        color: #F3F0E8;
        font-family: 'Archivo', sans-serif;
      }}
      #root {{
        position: relative;
        width: 1920px;
        height: 1080px;
        overflow: hidden;
        background: #061012;
      }}
      .scene-host {{
        position: absolute;
        inset: 0;
        width: 1920px;
        height: 1080px;
      }}
      #captions {{
        z-index: 60;
        pointer-events: none;
      }}
    </style>
  </head>
  <body>
    <div
      id="root"
      data-composition-id="main"
      data-start="0"
      data-duration="{total:.3f}"
      data-width="1920"
      data-height="1080"
    >
      <div
        id="ch1"
        class="clip scene-host"
        data-composition-id="ch1"
        data-composition-src="compositions/ch1_problem.html"
        data-start="{ch['ch1']['start']:.3f}"
        data-duration="{ch['ch1']['duration']:.3f}"
        data-track-index="1"
        data-track-kind="graphics"
        data-width="1920"
        data-height="1080"
        style="z-index: 10;"
      ></div>
      <div
        id="ch2"
        class="clip scene-host"
        data-composition-id="ch2"
        data-composition-src="compositions/ch2_flow.html"
        data-start="{ch['ch2']['start']:.3f}"
        data-duration="{ch['ch2']['duration']:.3f}"
        data-track-index="1"
        data-track-kind="graphics"
        data-width="1920"
        data-height="1080"
        style="z-index: 10;"
      ></div>
      <div
        id="ch3"
        class="clip scene-host"
        data-composition-id="ch3"
        data-composition-src="compositions/ch3_wartable.html"
        data-start="{ch['ch3']['start']:.3f}"
        data-duration="{ch['ch3']['duration']:.3f}"
        data-track-index="1"
        data-track-kind="graphics"
        data-width="1920"
        data-height="1080"
        style="z-index: 10;"
      ></div>
      <div
        id="ch4"
        class="clip scene-host"
        data-composition-id="ch4"
        data-composition-src="compositions/ch4_proof.html"
        data-start="{ch['ch4']['start']:.3f}"
        data-duration="{ch['ch4']['duration']:.3f}"
        data-track-index="1"
        data-track-kind="graphics"
        data-width="1920"
        data-height="1080"
        style="z-index: 10;"
      ></div>
      <div
        id="ch5"
        class="clip scene-host"
        data-composition-id="ch5"
        data-composition-src="compositions/ch5_jetbrains_close.html"
        data-start="{ch['ch5']['start']:.3f}"
        data-duration="{ch['ch5']['duration']:.3f}"
        data-track-index="1"
        data-track-kind="graphics"
        data-width="1920"
        data-height="1080"
        style="z-index: 10;"
      ></div>

      <div
        id="captions"
        class="clip scene-host"
        data-composition-id="captions"
        data-composition-src="compositions/captions.html"
        data-start="0"
        data-duration="{total:.3f}"
        data-track-index="2"
        data-track-kind="captions"
        data-width="1920"
        data-height="1080"
      ></div>

      <audio
        id="voiceover"
        class="clip"
        src="assets/voiceover.mp3"
        data-start="0"
        data-duration="{total:.3f}"
        data-volume="1.0"
        data-track-index="3"
      ></audio>
      <audio
        id="bgm_bed"
        class="clip"
        src="assets/bgm_bed.mp3"
        data-start="0"
        data-duration="{total:.3f}"
        data-volume="0.88"
        data-track-index="4"
      ></audio>
    </div>

    <script>
      const tl = gsap.timeline({{ paused: true }});
      window.__timelines = window.__timelines || {{}};
      window.__timelines["main"] = tl;
      tl.seek(0);
    </script>
  </body>
</html>
"""
    (ROOT / "index.html").write_text(content, encoding="utf-8")


def write_ch1(data: dict) -> None:
    ch = data["chapters"]["ch1"]
    b = beat_map(data)
    dur = ch["duration"]
    # Frame 0..3.50s = Ultra-crisp Broadcast Cover (doubles as 16:9 Devpost Thumbnail!)
    # 3.50s..end = Live clip_01_landing.mp4 (15.93s at 0.80x = 19.91s -> fills ch1 cleanly with zero freeze!)
    vid_start = 3.500
    vid_dur = round(dur - vid_start, 3)
    t_b3 = round(max(vid_start + 1.0, b["ch1_03"]["start"] - ch["start"]), 3)

    content = f"""<template>
  <style>
{FONT_FACE_CSS}
    #root {{
      position: absolute;
      inset: 0;
      background: #061012;
      overflow: hidden;
      font-family: 'Archivo', sans-serif;
      color: #F3F0E8;
    }}
    .ch1-bg-grid {{
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(to right, rgba(79, 209, 165, 0.06) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(79, 209, 165, 0.06) 1px, transparent 1px);
      background-size: 64px 64px;
    }}
    /* === COVER LAYER (Frame 0 = 16:9 Devpost Thumbnail) === */
    #ch1-cover {{
      position: absolute;
      inset: 0;
      z-index: 25;
      background: radial-gradient(circle at 22% 38%, rgba(20, 74, 65, 0.45), rgba(6, 16, 18, 0.96) 62%);
    }}
    .ch1-world-bg {{
      position: absolute;
      inset: 0;
      width: 1920px;
      height: 1080px;
      object-fit: cover;
      opacity: 0.28;
    }}
    .ch1-scrim {{
      position: absolute;
      inset: 0;
      background: linear-gradient(100deg, rgba(6, 16, 18, 0.96) 0%, rgba(6, 16, 18, 0.86) 54%, rgba(6, 16, 18, 0.34) 100%);
    }}
    .ch1-strategist {{
      position: absolute;
      right: 48px;
      bottom: 0;
      height: 980px;
      width: auto;
      object-fit: contain;
    }}
    .ch1-cover-content {{
      position: absolute;
      left: 112px;
      top: 132px;
      width: 1120px;
    }}
    .ch1-event-pill {{
      display: inline-flex;
      align-items: center;
      gap: 14px;
      padding: 12px 26px;
      border-radius: 999px;
      background: rgba(13, 30, 34, 0.94);
      border: 1.5px solid rgba(79, 209, 165, 0.6);
      font-family: 'JetBrains Mono', monospace;
      font-size: 28px;
      font-weight: 700;
      letter-spacing: 0.06em;
      color: #4FD1A5;
      margin-bottom: 34px;
    }}
    .ch1-event-dot {{
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: #4FD1A5;
      box-shadow: 0 0 14px #4FD1A5;
    }}
    .ch1-brand-row {{
      display: flex;
      align-items: center;
      gap: 28px;
      margin-bottom: 24px;
    }}
    .ch1-crest {{
      width: 106px;
      height: 106px;
      flex-shrink: 0;
    }}
    .ch1-crest svg {{
      width: 100%;
      height: 100%;
    }}
    .ch1-title {{
      font-family: 'Outfit', sans-serif;
      font-size: 116px;
      font-weight: 800;
      letter-spacing: -0.03em;
      line-height: 0.96;
      color: #F3F0E8;
    }}
    .ch1-subtitle {{
      font-family: 'Archivo', sans-serif;
      font-size: 46px;
      font-weight: 700;
      line-height: 1.24;
      color: #D7E5E0;
      max-width: 960px;
      margin-bottom: 42px;
    }}
    .ch1-subtitle span {{
      color: #4FD1A5;
    }}
    .ch1-proof-row {{
      display: flex;
      gap: 22px;
      margin-bottom: 38px;
    }}
    .ch1-proof-chip {{
      padding: 20px 28px;
      border-radius: 14px;
      background: rgba(11, 24, 28, 0.94);
      border: 1.5px solid rgba(243, 240, 232, 0.18);
    }}
    .ch1-proof-chip.emerald {{
      border-color: rgba(79, 209, 165, 0.62);
    }}
    .ch1-proof-chip.crimson {{
      border-color: rgba(255, 107, 115, 0.68);
    }}
    .ch1-chip-val {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 40px;
      font-weight: 700;
      color: #F3F0E8;
      line-height: 1.08;
    }}
    .ch1-proof-chip.emerald .ch1-chip-val {{
      color: #4FD1A5;
    }}
    .ch1-proof-chip.crimson .ch1-chip-val {{
      color: #FF7B82;
    }}
    .ch1-chip-lbl {{
      margin-top: 8px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 28px;
      font-weight: 600;
      letter-spacing: 0.04em;
      color: #B4C8C2;
      text-transform: uppercase;
      white-space: nowrap;
    }}
    .ch1-cover-foot {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 28px;
      font-weight: 600;
      color: #B4C8C2;
      letter-spacing: 0.03em;
    }}
    .ch1-cover-foot strong {{
      color: #F3F0E8;
    }}

    /* === ELEVATED STUDIO BROWSER STAGE (left:160 top:16 -> 1600x960; bottom y=976) === */
    #ch1-stage-wrap {{
      position: absolute;
      left: 160px;
      top: 16px;
      width: 1600px;
      height: 960px;
      border-radius: 16px;
      overflow: hidden;
      background: #0B1518;
      border: 1.5px solid rgba(79, 209, 165, 0.34);
      box-shadow: 0 24px 68px rgba(0, 0, 0, 0.72);
      z-index: 15;
    }}
    .ch1-chrome {{
      height: 60px;
      padding: 0 24px;
      background: #0B1418;
      border-bottom: 1px solid rgba(79, 209, 165, 0.22);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }}
    .ch1-chrome-left {{
      display: flex;
      align-items: center;
      gap: 12px;
    }}
    .ch1-dot {{
      width: 13px;
      height: 13px;
      border-radius: 50%;
    }}
    .ch1-url {{
      margin-left: 12px;
      padding: 7px 18px;
      border-radius: 8px;
      background: rgba(18, 35, 40, 0.9);
      border: 1px solid rgba(79, 209, 165, 0.28);
      font-family: 'JetBrains Mono', monospace;
      font-size: 21px;
      font-weight: 600;
      color: #D7E5E0;
      white-space: nowrap;
    }}
    .ch1-pills-bar {{
      display: flex;
      align-items: center;
      gap: 12px;
    }}
    .ch1-receipt-pill {{
      padding: 6px 16px;
      border-radius: 8px;
      background: rgba(79, 209, 165, 0.14);
      border: 1px solid rgba(79, 209, 165, 0.5);
      font-family: 'JetBrains Mono', monospace;
      font-size: 20px;
      font-weight: 700;
      color: #4FD1A5;
      white-space: nowrap;
    }}
    .ch1-viewport {{
      position: relative;
      width: 1600px;
      height: 900px;
      overflow: hidden;
      background: #061012;
    }}
    #ch1-cam-rig {{
      position: absolute;
      inset: 0;
      width: 1600px;
      height: 900px;
    }}
    #ch1-vid {{
      position: absolute;
      left: 0;
      top: 0;
      width: 1600px;
      height: 900px;
      object-fit: cover;
    }}
  </style>

  <div id="root" data-composition-id="ch1" data-width="1920" data-height="1080">
    <div class="ch1-bg-grid" data-layout-ignore="true"></div>

    <!-- Broadcast Cover (Frame 0 = Clean 16:9 Thumbnail) -->
    <div id="ch1-cover" data-hold="true">
      <img class="ch1-world-bg" src="assets/hero-world-bg.webp" alt="" data-layout-ignore="true" />
      <div class="ch1-scrim" data-layout-ignore="true"></div>
      <img class="ch1-strategist" src="assets/hero-strategist-cutout.webp" alt="" data-layout-ignore="true" />
      <div class="ch1-cover-content">
        <div class="ch1-event-pill">
          <span class="ch1-event-dot"></span>
          <span>CLOUD9 × JETBRAINS · 2026</span>
        </div>
        <div class="ch1-brand-row">
          <div class="ch1-crest">{CREST_SVG}</div>
          <h1 class="ch1-title">BARRIERDROP</h1>
        </div>
        <p class="ch1-subtitle">
          3-Rule <span>VALORANT</span> Match Briefs.<br/>
          Off-Camera Traps, 3D Rays &amp; Op Triggers.
        </p>
        <div class="ch1-proof-row">
          <div class="ch1-proof-chip emerald">
            <div class="ch1-chip-val">1,983</div>
            <div class="ch1-chip-lbl">PRO GAMES</div>
          </div>
          <div class="ch1-proof-chip">
            <div class="ch1-chip-val">40,601</div>
            <div class="ch1-chip-lbl">ROUNDS</div>
          </div>
          <div class="ch1-proof-chip crimson">
            <div class="ch1-chip-val">13 MAPS</div>
            <div class="ch1-chip-lbl">60CM CAD</div>
          </div>
        </div>
        <div class="ch1-cover-foot">
          <strong>barrierdrop.faizzz.web.id</strong> · Hard Refusal Gates
        </div>
      </div>
    </div>

    <!-- Live Production Stage (Preloader Breach -> Hero -> Blind Spot) -->
    <div id="ch1-stage-wrap">
      <div class="ch1-chrome" data-layout-ignore="true">
        <div class="ch1-chrome-left">
          <span class="ch1-dot" style="background:#C92A32;"></span>
          <span class="ch1-dot" style="background:#F59E0B;"></span>
          <span class="ch1-dot" style="background:#4FD1A5;"></span>
          <div class="ch1-url">https://barrierdrop.faizzz.web.id/</div>
        </div>
        <div class="ch1-pills-bar">
          <div id="ch1-pill-1" class="ch1-receipt-pill">1,983 GAMES</div>
          <div id="ch1-pill-2" class="ch1-receipt-pill">38 TEAMS</div>
          <div id="ch1-pill-3" class="ch1-receipt-pill">13 60CM MAPS</div>
        </div>
      </div>
      <div class="ch1-viewport">
        <div id="ch1-cam-rig" data-layout-allow-overflow="true">
          <video
            id="ch1-vid"
            class="clip"
            src="assets/clip_01_landing.mp4"
            muted
            playsinline
            data-start="{vid_start:.3f}"
            data-duration="{vid_dur:.3f}"
            data-playback-rate="0.80"
            data-hf-media-start-basis="local"
          ></video>
        </div>
      </div>
    </div>
  </div>

  <script>
    const tl = gsap.timeline({{ paused: true }});
    // Subtle alive drift on strategist silhouette during Cover hold, then clean crossfade into live Preloader
    tl.fromTo(".ch1-strategist", {{ scale: 1, x: 0 }}, {{ scale: 1.025, x: -12, duration: {vid_start:.3f}, ease: "none" }}, 0);
    tl.fromTo("#ch1-stage-wrap", {{ autoAlpha: 0 }}, {{ autoAlpha: 1, duration: 0.28, ease: "power2.out" }}, {max(0.1, vid_start - 0.08):.3f});
    tl.fromTo("#ch1-cover", {{ autoAlpha: 1 }}, {{ autoAlpha: 0, duration: 0.36, ease: "power2.inOut" }}, {vid_start:.3f});

    // Forensic receipt chips pop sequentially inside chrome bar on Beat 3
    tl.fromTo("#ch1-pill-1", {{ autoAlpha: 0, y: -10 }}, {{ autoAlpha: 1, y: 0, duration: 0.28, ease: "power3.out" }}, {t_b3:.3f});
    tl.fromTo("#ch1-pill-2", {{ autoAlpha: 0, y: -10 }}, {{ autoAlpha: 1, y: 0, duration: 0.28, ease: "power3.out" }}, {t_b3 + 0.22:.3f});
    tl.fromTo("#ch1-pill-3", {{ autoAlpha: 0, y: -10 }}, {{ autoAlpha: 1, y: 0, duration: 0.28, ease: "power3.out" }}, {t_b3 + 0.44:.3f});

    window.__timelines = window.__timelines || {{}};
    window.__timelines["ch1"] = tl;
  </script>
</template>
"""
    (COMPS / "ch1_problem.html").write_text(content, encoding="utf-8")


def write_ch2(data: dict) -> None:
    ch = data["chapters"]["ch2"]
    b = beat_map(data)
    t_b1 = round(max(0.25, b["ch2_01"]["start"] - ch["start"]), 3)
    t_b2 = round(max(1.0, b["ch2_02"]["start"] - ch["start"]), 3)
    t_b2_mid = round(t_b2 + b["ch2_02"]["duration"] * 0.48, 3)
    t_b3 = round(max(t_b2_mid + 0.6, b["ch2_03"]["start"] - ch["start"]), 3)
    t_b3_mid = round(t_b3 + b["ch2_03"]["duration"] * 0.50, 3)

    content = f"""<template>
  <style>
{FONT_FACE_CSS}
    #root {{
      position: absolute;
      inset: 0;
      background: #061012;
      overflow: hidden;
      font-family: 'Archivo', sans-serif;
      color: #F3F0E8;
    }}
    .ch2-haven-bg {{
      position: absolute;
      inset: 0;
      width: 1920px;
      height: 1080px;
      object-fit: cover;
      opacity: 0.10;
    }}
    .ch2-grid {{
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(to right, rgba(79, 209, 165, 0.06) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(79, 209, 165, 0.06) 1px, transparent 1px);
      background-size: 64px 64px;
    }}
    #ch2-header {{
      position: absolute;
      left: 96px;
      right: 96px;
      top: 78px;
    }}
    .ch2-eyebrow {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 28px;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: #4FD1A5;
      margin-bottom: 14px;
    }}
    .ch2-heading {{
      font-family: 'Outfit', sans-serif;
      font-size: 68px;
      font-weight: 800;
      letter-spacing: -0.025em;
      line-height: 1.08;
      color: #F3F0E8;
    }}
    .ch2-flow-zone {{
      position: absolute;
      left: 96px;
      right: 96px;
      top: 292px;
      height: 444px;
    }}
    .ch2-arrows {{
      position: absolute;
      inset: 0;
      width: 1728px;
      height: 444px;
      pointer-events: none;
      z-index: 5;
    }}
    .ch2-line-bg {{
      stroke: rgba(79, 209, 165, 0.22);
      stroke-width: 4;
      fill: none;
    }}
    .ch2-line-draw {{
      stroke: #4FD1A5;
      stroke-width: 5;
      fill: none;
      stroke-dasharray: 100 120;
      stroke-dashoffset: 110;
    }}
    .ch2-nodes {{
      position: relative;
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 40px;
      z-index: 10;
    }}
    .ch2-card {{
      height: 420px;
      padding: 32px 28px;
      border-radius: 18px;
      background: #0B191D;
      border: 2px solid rgba(79, 209, 165, 0.26);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      box-shadow: 0 18px 42px rgba(0, 0, 0, 0.48);
    }}
    .ch2-step-num {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 28px;
      font-weight: 700;
      color: #4FD1A5;
      letter-spacing: 0.08em;
    }}
    .ch2-card-title {{
      margin-top: 14px;
      font-family: 'Outfit', sans-serif;
      font-size: 38px;
      font-weight: 800;
      line-height: 1.12;
      color: #F3F0E8;
    }}
    .ch2-card-body {{
      margin-top: 14px;
      font-family: 'Archivo', sans-serif;
      font-size: 28px;
      font-weight: 500;
      line-height: 1.32;
      color: #C0D3CD;
    }}
    .ch2-card-tag {{
      align-self: flex-start;
      padding: 10px 16px;
      border-radius: 10px;
      background: rgba(79, 209, 165, 0.14);
      border: 1px solid rgba(79, 209, 165, 0.42);
      font-family: 'JetBrains Mono', monospace;
      font-size: 28px;
      font-weight: 700;
      color: #4FD1A5;
      white-space: nowrap;
    }}
    .ch2-card-tag.crimson {{
      background: rgba(201, 42, 50, 0.18);
      border-color: rgba(255, 107, 115, 0.55);
      color: #FF8087;
    }}
    #ch2-footer-bar {{
      position: absolute;
      left: 96px;
      right: 96px;
      top: 786px;
      padding: 24px 36px;
      border-radius: 14px;
      background: rgba(11, 25, 29, 0.94);
      border: 1.5px solid rgba(243, 240, 232, 0.16);
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-family: 'JetBrains Mono', monospace;
      font-size: 28px;
      font-weight: 600;
      color: #C0D3CD;
    }}
    #ch2-footer-bar strong {{
      color: #4FD1A5;
    }}
  </style>

  <div id="root" data-composition-id="ch2" data-width="1920" data-height="1080">
    <img class="ch2-haven-bg" src="assets/region-haven.webp" alt="" data-layout-ignore="true" />
    <div class="ch2-grid" data-layout-ignore="true"></div>

    <div id="ch2-header">
      <div class="ch2-eyebrow">END-TO-END COACH WORKFLOW · UNDER 2 MINUTES</div>
      <h2 class="ch2-heading">From 40,601 Rounds to One Stage Card</h2>
    </div>

    <div class="ch2-flow-zone">
      <svg class="ch2-arrows" viewBox="0 0 1728 444" data-layout-ignore="true">
        <path class="ch2-line-bg" d="M402 210 L442 210" />
        <path class="ch2-line-bg" d="M844 210 L884 210" />
        <path class="ch2-line-bg" d="M1286 210 L1326 210" />
        <path id="ch2-conn-1" class="ch2-line-draw" pathLength="100" d="M402 210 L442 210" />
        <path id="ch2-conn-2" class="ch2-line-draw" pathLength="100" d="M844 210 L884 210" />
        <path id="ch2-conn-3" class="ch2-line-draw" pathLength="100" d="M1286 210 L1326 210" />
      </svg>

      <div class="ch2-nodes">
        <div id="ch2-n1" class="ch2-card">
          <div>
            <div class="ch2-step-num">STEP 01</div>
            <div class="ch2-card-title">Lock Matchup</div>
            <div class="ch2-card-body">Select opponent &amp; map across 38 pro teams.</div>
          </div>
          <div class="ch2-card-tag">5Hz / 1Hz</div>
        </div>

        <div id="ch2-n2" class="ch2-card">
          <div>
            <div class="ch2-step-num">STEP 02</div>
            <div class="ch2-card-title">3-Rule Map</div>
            <div class="ch2-card-body">Isolate buy traps, 3D rays &amp; Op bank curve.</div>
          </div>
          <div class="ch2-card-tag">60cm CAD</div>
        </div>

        <div id="ch2-n3" class="ch2-card">
          <div>
            <div class="ch2-step-num">STEP 03</div>
            <div class="ch2-card-title">Verify Gates</div>
            <div class="ch2-card-body">Inspect VOD clips &amp; hard refusal locks.</div>
          </div>
          <div class="ch2-card-tag crimson">&lt;10g LOCK</div>
        </div>

        <div id="ch2-n4" class="ch2-card">
          <div>
            <div class="ch2-step-num">STEP 04</div>
            <div class="ch2-card-title">Stage Export</div>
            <div class="ch2-card-body">Ship to Discord, .md, or 1-page print card.</div>
          </div>
          <div class="ch2-card-tag">1-PAGE A4</div>
        </div>
      </div>
    </div>

    <div id="ch2-footer-bar">
      <span><strong>0</strong> RIOT PNGS</span>
      <span><strong>291.6 KB</strong> GZIPPED JSON</span>
      <span><strong>0</strong> RAW GRID FEEDS</span>
    </div>
  </div>

  <script>
    const tl = gsap.timeline({{ paused: true }});
    tl.fromTo("#ch2-header", {{ opacity: 0.72, y: 12 }}, {{ opacity: 1, y: 0, duration: 0.35, ease: "power3.out" }}, 0);
    tl.fromTo(["#ch2-n1", "#ch2-n2", "#ch2-n3", "#ch2-n4"], {{ opacity: 0.36, y: 0, scale: 1 }}, {{ opacity: 0.36, y: 0, scale: 1, duration: 0.01 }}, 0);

    tl.fromTo("#ch2-n1", {{ opacity: 0.36, y: 0, scale: 1, borderColor: "rgba(79,209,165,0.26)" }}, {{ opacity: 1, y: -10, scale: 1.02, borderColor: "#4FD1A5", duration: 0.42, ease: "power3.out" }}, {t_b2:.3f});
    tl.to("#ch2-conn-1", {{ strokeDashoffset: 0, autoRound: false, duration: 0.35, ease: "power2.out" }}, {t_b2 + 0.35:.3f});

    tl.fromTo("#ch2-n2", {{ opacity: 0.36, y: 0, scale: 1, borderColor: "rgba(79,209,165,0.26)" }}, {{ opacity: 1, y: -10, scale: 1.02, borderColor: "#4FD1A5", duration: 0.42, ease: "power3.out" }}, {t_b2_mid:.3f});
    tl.to("#ch2-conn-2", {{ strokeDashoffset: 0, autoRound: false, duration: 0.35, ease: "power2.out" }}, {t_b2_mid + 0.35:.3f});

    tl.fromTo("#ch2-n3", {{ opacity: 0.36, y: 0, scale: 1, borderColor: "rgba(79,209,165,0.26)" }}, {{ opacity: 1, y: -10, scale: 1.02, borderColor: "#FF6B73", duration: 0.42, ease: "power3.out" }}, {t_b3:.3f});
    tl.to("#ch2-conn-3", {{ strokeDashoffset: 0, autoRound: false, duration: 0.35, ease: "power2.out" }}, {t_b3 + 0.35:.3f});

    tl.fromTo("#ch2-n4", {{ opacity: 0.36, y: 0, scale: 1, borderColor: "rgba(79,209,165,0.26)" }}, {{ opacity: 1, y: -10, scale: 1.02, borderColor: "#4FD1A5", duration: 0.42, ease: "power3.out" }}, {t_b3_mid:.3f});
    tl.fromTo("#ch2-footer-bar", {{ opacity: 0.48, y: 10 }}, {{ opacity: 1, y: 0, duration: 0.40, ease: "power2.out" }}, {t_b1:.3f});

    window.__timelines = window.__timelines || {{}};
    window.__timelines["ch2"] = tl;
  </script>
</template>
"""
    (COMPS / "ch2_flow.html").write_text(content, encoding="utf-8")


def write_ch3(data: dict) -> None:
    ch = data["chapters"]["ch3"]
    b = beat_map(data)
    dur = ch["duration"]
    # clip_02_brief.mp4 is 50.47s -> at 1.05x it finishes at 48.06s right after .md download toast,
    # then print-coach-card.png slides over cleanly for the final ~4.2s!
    vid_dur = round(min(48.00, dur), 3)

    t2 = round(b["ch3_02"]["start"] - ch["start"], 3)
    t3 = round(b["ch3_03"]["start"] - ch["start"], 3)
    t4 = round(b["ch3_04"]["start"] - ch["start"], 3)
    t5 = round(b["ch3_05"]["start"] - ch["start"], 3)
    t6 = round(b["ch3_06"]["start"] - ch["start"], 3)
    t7 = round(b["ch3_07"]["start"] - ch["start"], 3)
    t_print = round(min(vid_dur - 0.35, max(t7 + 2.6, dur - 4.2)), 3)
    print_hold_dur = round(max(1.2, dur - t_print - 0.15), 3)

    # Gentle studio punch-ins (scale <= 1.08) so zero left/top UI labels clip
    x_r1, y_r1 = clamp_pan(-42, 18, 1.08)
    x_pin, y_pin = clamp_pan(44, -10, 1.08)
    x_r2, y_r2 = clamp_pan(-44, 6, 1.08)
    x_r3, y_r3 = clamp_pan(-38, -16, 1.07)

    content = f"""<template>
  <style>
{FONT_FACE_CSS}
    #root {{
      position: absolute;
      inset: 0;
      background: #061012;
      overflow: hidden;
      font-family: 'Archivo', sans-serif;
      color: #F3F0E8;
    }}
    .ch3-bg-grid {{
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(to right, rgba(79, 209, 165, 0.05) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(79, 209, 165, 0.05) 1px, transparent 1px);
      background-size: 64px 64px;
    }}
    /* Elevated Studio Browser Stage: y=16..976 (exact 1600x900 viewport + 60px chrome) */
    .ch3-stage {{
      position: absolute;
      left: 160px;
      top: 16px;
      width: 1600px;
      height: 960px;
      border-radius: 16px;
      overflow: hidden;
      background: #0A1417;
      border: 1.5px solid rgba(79, 209, 165, 0.36);
      box-shadow: 0 24px 70px rgba(0, 0, 0, 0.72);
    }}
    .ch3-chrome {{
      height: 60px;
      padding: 0 24px;
      background: #0B1519;
      border-bottom: 1px solid rgba(79, 209, 165, 0.24);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }}
    .ch3-chrome-left {{
      display: flex;
      align-items: center;
      gap: 11px;
    }}
    .ch3-dot {{
      width: 13px;
      height: 13px;
      border-radius: 50%;
    }}
    .ch3-url {{
      margin-left: 12px;
      padding: 7px 18px;
      border-radius: 8px;
      background: rgba(18, 35, 40, 0.92);
      border: 1px solid rgba(79, 209, 165, 0.32);
      font-family: 'JetBrains Mono', monospace;
      font-size: 21px;
      font-weight: 600;
      color: #E2EFEA;
      white-space: nowrap;
    }}
    .ch3-rail {{
      display: flex;
      gap: 10px;
    }}
    .ch3-rail-item {{
      padding: 6px 14px;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.14);
      font-family: 'JetBrains Mono', monospace;
      font-size: 19px;
      font-weight: 700;
      color: #8BA39C;
      white-space: nowrap;
    }}
    .ch3-viewport {{
      position: relative;
      width: 1600px;
      height: 900px;
      overflow: hidden;
      background: #061012;
    }}
    #ch3-cam-rig {{
      position: absolute;
      inset: 0;
      width: 1600px;
      height: 900px;
      transform-origin: center center;
    }}
    #ch3-vid {{
      position: absolute;
      left: 0;
      top: 0;
      width: 1600px;
      height: 900px;
      object-fit: cover;
    }}
    /* Crisp Ink-Saver 1-Page Landscape Print Card Showcase Overlay */
    #ch3-print-showcase {{
      position: absolute;
      inset: 0;
      z-index: 25;
      background: rgba(6, 16, 18, 0.95);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 18px;
    }}
    .ch3-print-badge {{
      padding: 10px 26px;
      border-radius: 999px;
      background: rgba(79, 209, 165, 0.16);
      border: 1.5px solid #4FD1A5;
      font-family: 'JetBrains Mono', monospace;
      font-size: 28px;
      font-weight: 700;
      color: #4FD1A5;
      letter-spacing: 0.05em;
    }}
    #ch3-print-img {{
      height: 736px;
      width: auto;
      border-radius: 10px;
      border: 2px solid rgba(243, 240, 232, 0.35);
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.78);
    }}
  </style>

  <div id="root" data-composition-id="ch3" data-width="1920" data-height="1080">
    <div class="ch3-bg-grid" data-layout-ignore="true"></div>
    <div class="ch3-stage">
      <div class="ch3-chrome" data-layout-ignore="true">
        <div class="ch3-chrome-left">
          <span class="ch3-dot" style="background:#C92A32;"></span>
          <span class="ch3-dot" style="background:#F59E0B;"></span>
          <span class="ch3-dot" style="background:#4FD1A5;"></span>
          <div class="ch3-url">https://barrierdrop.faizzz.web.id/brief</div>
        </div>
        <div class="ch3-rail">
          <div id="ch3-r1" class="ch3-rail-item">01 TRAPS</div>
          <div id="ch3-r2" class="ch3-rail-item">02 3D RAYS</div>
          <div id="ch3-r3" class="ch3-rail-item">03 OP CURVE</div>
          <div id="ch3-r4" class="ch3-rail-item">04 VOD &amp; EXPORT</div>
        </div>
      </div>

      <div class="ch3-viewport">
        <div id="ch3-cam-rig" data-layout-allow-overflow="true">
          <video
            id="ch3-vid"
            class="clip"
            src="assets/clip_02_brief.mp4"
            muted
            playsinline
            data-start="0"
            data-duration="{vid_dur:.3f}"
            data-playback-rate="1.05"
            data-hf-media-start-basis="local"
          ></video>
        </div>

        <div id="ch3-print-showcase" data-hold="true">
          <div class="ch3-print-badge">1-PAGE INK-SAVER PRINT CARD · A4 / US-LETTER</div>
          <img id="ch3-print-img" src="assets/print-coach-card.png" alt="1-page landscape coach print card" />
        </div>
      </div>
    </div>
  </div>

  <script>
    const tl = gsap.timeline({{ paused: true }});
    tl.fromTo("#ch3-print-showcase", {{ autoAlpha: 0, y: 24 }}, {{ autoAlpha: 0, y: 24, duration: 0.01 }}, 0);

    // Rail highlights + mathematically clamped camera punch-ins synced to clip_02_brief.mp4 events
    tl.fromTo("#ch3-r1", {{ color: "#8BA39C", borderColor: "rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.04)" }},
      {{ color: "#4FD1A5", borderColor: "#4FD1A5", backgroundColor: "rgba(79,209,165,0.18)", duration: 0.3 }}, {t2:.3f});
    tl.fromTo("#ch3-cam-rig", {{ scale: 1, x: 0, y: 0 }}, {{ scale: 1.08, x: {x_r1}, y: {y_r1}, duration: 0.85, ease: "power2.inOut" }}, {t2:.3f});

    tl.to("#ch3-cam-rig", {{ scale: 1.08, x: {x_pin}, y: {y_pin}, duration: 0.90, ease: "power2.inOut" }}, {t3:.3f});

    tl.to("#ch3-r1", {{ color: "#8BA39C", borderColor: "rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.04)", duration: 0.25 }}, {t4:.3f});
    tl.fromTo("#ch3-r2", {{ color: "#8BA39C", borderColor: "rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.04)" }},
      {{ color: "#FF7B82", borderColor: "#FF6B73", backgroundColor: "rgba(201,42,50,0.22)", duration: 0.3 }}, {t4:.3f});
    tl.to("#ch3-cam-rig", {{ scale: 1.08, x: {x_r2}, y: {y_r2}, duration: 0.85, ease: "power2.inOut" }}, {t4:.3f});

    tl.to("#ch3-r2", {{ color: "#8BA39C", borderColor: "rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.04)", duration: 0.25 }}, {t5:.3f});
    tl.fromTo("#ch3-r3", {{ color: "#8BA39C", borderColor: "rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.04)" }},
      {{ color: "#F59E0B", borderColor: "#F59E0B", backgroundColor: "rgba(245,158,11,0.18)", duration: 0.3 }}, {t5:.3f});
    tl.to("#ch3-cam-rig", {{ scale: 1.07, x: {x_r3}, y: {y_r3}, duration: 0.85, ease: "power2.inOut" }}, {t5:.3f});

    // Reset smoothly to 1.0x full frame for Key VOD Drawer & 5-Step Interactive Guide Modal
    tl.to("#ch3-r3", {{ color: "#8BA39C", borderColor: "rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.04)", duration: 0.25 }}, {t6:.3f});
    tl.fromTo("#ch3-r4", {{ color: "#8BA39C", borderColor: "rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.04)" }},
      {{ color: "#4FD1A5", borderColor: "#4FD1A5", backgroundColor: "rgba(79,209,165,0.18)", duration: 0.3 }}, {t6:.3f});
    tl.to("#ch3-cam-rig", {{ scale: 1.0, x: 0, y: 0, duration: 0.70, ease: "power2.out" }}, {max(t5 + 1.5, t6 - 0.5):.3f});

    // Beat 7 finale: Reveal real 1-page ink-saver landscape Coach Print Card with slow alive push-in
    tl.to("#ch3-print-showcase", {{ autoAlpha: 1, y: 0, duration: 0.45, ease: "power3.out" }}, {t_print:.3f});
    tl.fromTo("#ch3-print-img", {{ scale: 0.97 }}, {{ scale: 1.02, duration: {print_hold_dur:.3f}, ease: "none" }}, {t_print:.3f});

    window.__timelines = window.__timelines || {{}};
    window.__timelines["ch3"] = tl;
  </script>
</template>
"""
    (COMPS / "ch3_wartable.html").write_text(content, encoding="utf-8")


def write_ch4(data: dict) -> None:
    ch = data["chapters"]["ch4"]
    b = beat_map(data)
    dur = ch["duration"]

    t2 = round(b["ch4_02"]["start"] - ch["start"], 3)
    t3 = round(b["ch4_03"]["start"] - ch["start"], 3)
    # clip_03 (19.37s) at 0.82x with 0.50s trim = 23.01s; clip_04 (17.73s) at 0.78x with 0.45s trim = 22.15s
    split_t = round(min(23.00, max(12.0, t3 - 0.15)), 3)
    audit_dur = round(max(1.0, dur - split_t), 3)

    x_ref, y_ref = clamp_pan(-40, 8, 1.07)

    content = f"""<template>
  <style>
{FONT_FACE_CSS}
    #root {{
      position: absolute;
      inset: 0;
      background: #061012;
      overflow: hidden;
      font-family: 'Archivo', sans-serif;
      color: #F3F0E8;
    }}
    .ch4-bg-grid {{
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(to right, rgba(79, 209, 165, 0.05) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(79, 209, 165, 0.05) 1px, transparent 1px);
      background-size: 64px 64px;
    }}
    .ch4-stage {{
      position: absolute;
      left: 160px;
      top: 16px;
      width: 1600px;
      height: 960px;
      border-radius: 16px;
      overflow: hidden;
      background: #0A1417;
      border: 1.5px solid rgba(79, 209, 165, 0.36);
      box-shadow: 0 24px 70px rgba(0, 0, 0, 0.72);
    }}
    .ch4-chrome {{
      height: 60px;
      padding: 0 24px;
      background: #0B1519;
      border-bottom: 1px solid rgba(79, 209, 165, 0.24);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }}
    .ch4-chrome-left {{
      display: flex;
      align-items: center;
      gap: 11px;
    }}
    .ch4-dot {{
      width: 13px;
      height: 13px;
      border-radius: 50%;
    }}
    .ch4-url-stack {{
      position: relative;
      margin-left: 12px;
      width: 600px;
      height: 40px;
    }}
    .ch4-url {{
      position: absolute;
      left: 0;
      top: 0;
      width: 600px;
      height: 40px;
      display: flex;
      align-items: center;
      padding: 0 18px;
      border-radius: 8px;
      background: rgba(18, 35, 40, 0.92);
      border: 1px solid rgba(79, 209, 165, 0.32);
      font-family: 'JetBrains Mono', monospace;
      font-size: 20px;
      font-weight: 600;
      color: #E2EFEA;
      white-space: nowrap;
    }}
    #ch4-url-audit {{
      opacity: 0;
      visibility: hidden;
    }}
    .ch4-badges {{
      display: flex;
      gap: 10px;
    }}
    .ch4-badge {{
      padding: 6px 15px;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.14);
      font-family: 'JetBrains Mono', monospace;
      font-size: 19px;
      font-weight: 700;
      color: #8BA39C;
      white-space: nowrap;
    }}
    .ch4-viewport {{
      position: relative;
      width: 1600px;
      height: 900px;
      overflow: hidden;
      background: #061012;
    }}
    #ch4-cam-rig {{
      position: absolute;
      inset: 0;
      width: 1600px;
      height: 900px;
      transform-origin: center center;
    }}
    #ch4-vid-self,
    #ch4-vid-audit {{
      position: absolute;
      left: 0;
      top: 0;
      width: 1600px;
      height: 900px;
      object-fit: cover;
    }}
  </style>

  <div id="root" data-composition-id="ch4" data-width="1920" data-height="1080">
    <div class="ch4-bg-grid" data-layout-ignore="true"></div>
    <div class="ch4-stage">
      <div class="ch4-chrome" data-layout-ignore="true">
        <div class="ch4-chrome-left">
          <span class="ch4-dot" style="background:#C92A32;"></span>
          <span class="ch4-dot" style="background:#F59E0B;"></span>
          <span class="ch4-dot" style="background:#4FD1A5;"></span>
          <div class="ch4-url-stack" data-layout-allow-overlap="true">
            <div id="ch4-url-self" class="ch4-url">https://barrierdrop.faizzz.web.id/self-scout</div>
            <div id="ch4-url-audit" class="ch4-url">https://barrierdrop.faizzz.web.id/audit</div>
          </div>
        </div>
        <div class="ch4-badges">
          <div id="ch4-b1" class="ch4-badge">C9 SELF-SCOUT</div>
          <div id="ch4-b2" class="ch4-badge">HARD REFUSAL (&lt;10g)</div>
          <div id="ch4-b3" class="ch4-badge">AUDIT · 717 FOLDS</div>
        </div>
      </div>

      <div class="ch4-viewport">
        <div id="ch4-cam-rig" data-layout-allow-overflow="true">
          <video
            id="ch4-vid-self"
            class="clip"
            src="assets/clip_03_selfscout.mp4"
            muted
            playsinline
            data-start="0"
            data-media-start="0.50"
            data-duration="{split_t:.3f}"
            data-playback-rate="0.94"
            data-hf-media-start-basis="local"
          ></video>
          <video
            id="ch4-vid-audit"
            class="clip"
            src="assets/clip_04_audit.mp4"
            muted
            playsinline
            data-start="{split_t:.3f}"
            data-media-start="0.45"
            data-duration="{audit_dur:.3f}"
            data-playback-rate="0.78"
            data-hf-media-start-basis="local"
          ></video>
        </div>
      </div>
    </div>
  </div>

  <script>
    const tl = gsap.timeline({{ paused: true }});
    tl.fromTo("#ch4-b1", {{ color: "#4FD1A5", borderColor: "#4FD1A5", backgroundColor: "rgba(79,209,165,0.18)" }},
      {{ color: "#4FD1A5", borderColor: "#4FD1A5", backgroundColor: "rgba(79,209,165,0.18)", duration: 0.01 }}, 0);

    // Beat 2: Summit 3g Hard Refusal Gate -> highlight crimson badge & clamped zoom
    tl.to("#ch4-b1", {{ color: "#8BA39C", borderColor: "rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.04)", duration: 0.25 }}, {t2:.3f});
    tl.fromTo("#ch4-b2", {{ color: "#8BA39C", borderColor: "rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.04)" }},
      {{ color: "#FF7B82", borderColor: "#FF6B73", backgroundColor: "rgba(201,42,50,0.24)", duration: 0.3 }}, {t2:.3f});
    tl.fromTo("#ch4-cam-rig", {{ scale: 1, x: 0, y: 0 }}, {{ scale: 1.07, x: {x_ref}, y: {y_ref}, duration: 0.85, ease: "power2.inOut" }}, {t2 + 0.55:.3f});

    // Cut cleanly to /audit at split_t
    tl.to("#ch4-cam-rig", {{ scale: 1.0, x: 0, y: 0, duration: 0.35, ease: "power2.out" }}, {max(0.5, split_t - 0.35):.3f});
    tl.to("#ch4-url-self", {{ autoAlpha: 0, duration: 0.2 }}, {split_t:.3f});
    tl.fromTo("#ch4-url-audit", {{ autoAlpha: 0 }}, {{ autoAlpha: 1, duration: 0.2 }}, {split_t:.3f});
    tl.to("#ch4-b2", {{ color: "#8BA39C", borderColor: "rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.04)", duration: 0.25 }}, {split_t:.3f});
    tl.fromTo("#ch4-b3", {{ color: "#8BA39C", borderColor: "rgba(255,255,255,0.14)", backgroundColor: "rgba(255,255,255,0.04)" }},
      {{ color: "#4FD1A5", borderColor: "#4FD1A5", backgroundColor: "rgba(79,209,165,0.18)", duration: 0.3 }}, {split_t:.3f});

    window.__timelines = window.__timelines || {{}};
    window.__timelines["ch4"] = tl;
  </script>
</template>
"""
    (COMPS / "ch4_proof.html").write_text(content, encoding="utf-8")


def write_ch5(data: dict) -> None:
    ch = data["chapters"]["ch5"]
    b = beat_map(data)
    dur = ch["duration"]
    t_close = round(max(6.0, b["ch5_02"]["start"] - ch["start"] - 0.22), 3)
    end_hold_dur = round(max(4.2, dur - t_close - 0.15), 3)

    # Sequential card spotlight cues spread across ch5_01 so every card pulses alive (<2.8s between moves!)
    s1 = 0.20
    s2 = round(t_close * 0.24, 3)
    s3 = round(t_close * 0.50, 3)
    s4 = round(t_close * 0.74, 3)

    content = f"""<template>
  <style>
{FONT_FACE_CSS}
    #root {{
      position: absolute;
      inset: 0;
      background: #061012;
      overflow: hidden;
      font-family: 'Archivo', sans-serif;
      color: #F3F0E8;
    }}
    .ch5-grid {{
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(to right, rgba(79, 209, 165, 0.06) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(79, 209, 165, 0.06) 1px, transparent 1px);
      background-size: 64px 64px;
    }}
    /* === PART A: JETBRAINS + VERIFICATION 2x2 LEDGER === */
    #ch5-ledger {{
      position: absolute;
      inset: 0;
      z-index: 15;
    }}
    #ch5-header {{
      position: absolute;
      left: 96px;
      right: 96px;
      top: 66px;
    }}
    .ch5-eyebrow {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 28px;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: #4FD1A5;
      margin-bottom: 12px;
    }}
    .ch5-heading {{
      font-family: 'Outfit', sans-serif;
      font-size: 64px;
      font-weight: 800;
      letter-spacing: -0.025em;
      line-height: 1.08;
      color: #F3F0E8;
    }}
    .ch5-cards {{
      position: absolute;
      left: 96px;
      right: 96px;
      top: 242px;
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 30px;
    }}
    .ch5-card {{
      padding: 32px 34px;
      border-radius: 18px;
      background: #0B191D;
      border: 2px solid rgba(79, 209, 165, 0.28);
      box-shadow: 0 18px 46px rgba(0, 0, 0, 0.5);
    }}
    .ch5-card.crimson {{
      border-color: rgba(255, 107, 115, 0.36);
    }}
    .ch5-card-top {{
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 16px;
      margin-bottom: 14px;
    }}
    .ch5-card-kicker {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 28px;
      font-weight: 700;
      color: #A4BAB4;
      letter-spacing: 0.03em;
    }}
    .ch5-card-stat {{
      font-family: 'Outfit', sans-serif;
      font-size: 56px;
      font-weight: 800;
      color: #4FD1A5;
      line-height: 1;
      white-space: nowrap;
    }}
    .ch5-card.crimson .ch5-card-stat {{
      color: #FF7B82;
    }}
    .ch5-card-title {{
      font-family: 'Outfit', sans-serif;
      font-size: 36px;
      font-weight: 700;
      color: #F3F0E8;
      margin-bottom: 10px;
    }}
    .ch5-card-desc {{
      font-family: 'Archivo', sans-serif;
      font-size: 28px;
      font-weight: 500;
      line-height: 1.32;
      color: #C4D6D0;
    }}

    /* === PART B: CLEAN END CARD HOLD (>= 4.2s after final word) === */
    #ch5-endcard {{
      position: absolute;
      inset: 0;
      z-index: 25;
      background: radial-gradient(circle at 50% 42%, rgba(20, 74, 65, 0.48), rgba(6, 16, 18, 0.98) 65%);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding-bottom: 72px;
      text-align: center;
    }}
    #ch5-end-crest {{
      width: 118px;
      height: 118px;
      margin-bottom: 22px;
    }}
    #ch5-end-crest svg {{
      width: 100%;
      height: 100%;
    }}
    .ch5-end-title {{
      font-family: 'Outfit', sans-serif;
      font-size: 112px;
      font-weight: 800;
      letter-spacing: -0.03em;
      line-height: 0.98;
      color: #F3F0E8;
      margin-bottom: 16px;
    }}
    .ch5-end-tag {{
      font-family: 'Archivo', sans-serif;
      font-size: 44px;
      font-weight: 700;
      color: #4FD1A5;
      margin-bottom: 44px;
    }}
    .ch5-cta-row {{
      display: flex;
      gap: 28px;
      margin-bottom: 40px;
    }}
    .ch5-cta-box {{
      padding: 24px 36px;
      border-radius: 16px;
      background: rgba(11, 25, 29, 0.94);
      border: 2px solid rgba(79, 209, 165, 0.65);
      text-align: left;
    }}
    .ch5-cta-box.repo {{
      border-color: rgba(243, 240, 232, 0.35);
    }}
    .ch5-cta-label {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 28px;
      font-weight: 700;
      letter-spacing: 0.05em;
      color: #4FD1A5;
      margin-bottom: 8px;
    }}
    .ch5-cta-box.repo .ch5-cta-label {{
      color: #C0D3CD;
    }}
    .ch5-cta-url {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 32px;
      font-weight: 700;
      color: #F3F0E8;
    }}
    .ch5-end-meta {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 28px;
      font-weight: 600;
      letter-spacing: 0.04em;
      color: #B4C8C2;
    }}
    .ch5-sweep-track {{
      margin-top: 18px;
      width: 100%;
      height: 5px;
      border-radius: 999px;
      background: rgba(79, 209, 165, 0.16);
      overflow: hidden;
    }}
    #ch5-sweep-fill {{
      width: 100%;
      height: 100%;
      background: linear-gradient(90deg, #4FD1A5 0%, #34D399 70%, #F3F0E8 100%);
      transform-origin: left center;
    }}
  </style>

  <div id="root" data-composition-id="ch5" data-width="1920" data-height="1080">
    <div class="ch5-grid" data-layout-ignore="true"></div>

    <div id="ch5-ledger">
      <div id="ch5-header">
        <div class="ch5-eyebrow">ENGINEERING QUALITY · CLOUD9 × JETBRAINS 2026</div>
        <h2 class="ch5-heading">Verified with WebStorm &amp; IntelliJ HTTP Client</h2>
        <div class="ch5-sweep-track" data-layout-ignore="true">
          <div id="ch5-sweep-fill"></div>
        </div>
      </div>
      <div class="ch5-cards">
        <div id="ch5-c1" class="ch5-card">
          <div class="ch5-card-top">
            <span class="ch5-card-kicker">WEBSTORM 2026.3.2</span>
            <span class="ch5-card-stat">10 → 0</span>
          </div>
          <div class="ch5-card-title">Zero Inspection Findings</div>
          <div class="ch5-card-desc">Resolved 10 CSS &amp; TS defects to 0 across 22 files + 5 Run Configs.</div>
        </div>

        <div id="ch5-c2" class="ch5-card">
          <div class="ch5-card-top">
            <span class="ch5-card-kicker">INTELLIJ HTTP CLIENT</span>
            <span class="ch5-card-stat">12 / 12</span>
          </div>
          <div class="ch5-card-title">Live Edge Assertions</div>
          <div class="ch5-card-desc">ijhttp 2026.3 checks CSP, Summit refusal, 717 folds &amp; 404 anti-leak guard.</div>
        </div>

        <div id="ch5-c3" class="ch5-card">
          <div class="ch5-card-top">
            <span class="ch5-card-kicker">PLAYWRIGHT + PYTEST</span>
            <span class="ch5-card-stat">14 / 14</span>
          </div>
          <div class="ch5-card-title">E2E &amp; ETL Regression Gates</div>
          <div class="ch5-card-desc">4/4 live production Playwright E2E + 10/10 ETL pytest + 0 hardcoded stats.</div>
        </div>

        <div id="ch5-c4" class="ch5-card crimson">
          <div class="ch5-card-top">
            <span class="ch5-card-kicker">GRID LICENSE &amp; CSP</span>
            <span class="ch5-card-stat">0 LEAKS</span>
          </div>
          <div class="ch5-card-title">Strict CSP &amp; Public MIT</div>
          <div class="ch5-card-desc">Zero raw GRID feeds, zero Riot minimap PNGs, Trusted Types enforced live.</div>
        </div>
      </div>
    </div>

    <div id="ch5-endcard" data-hold="true">
      <div id="ch5-end-crest">{CREST_SVG}</div>
      <h2 class="ch5-end-title">BARRIERDROP</h2>
      <div class="ch5-end-tag">Three Rules. Zero Bluffing.</div>
      <div class="ch5-cta-row">
        <div class="ch5-cta-box">
          <div class="ch5-cta-label">LIVE APP</div>
          <div class="ch5-cta-url">barrierdrop.faizzz.web.id</div>
        </div>
        <div class="ch5-cta-box repo">
          <div class="ch5-cta-label">OPEN SOURCE · MIT</div>
          <div class="ch5-cta-url">github.com/Faiz-abdurrachman/barrierdrop</div>
        </div>
      </div>
      <div class="ch5-end-meta">CLOUD9 × JETBRAINS 2026 · 1,983 PRO GAMES · 40,601 ROUNDS</div>
    </div>
  </div>

  <script>
    const tl = gsap.timeline({{ paused: true }});
    // Hide End Card cleanly at t=0; Ledger visible immediately at 0.72 -> 1.0
    tl.fromTo("#ch5-endcard", {{ autoAlpha: 0, scale: 0.98 }}, {{ autoAlpha: 0, scale: 0.98, duration: 0.01 }}, 0);
    tl.fromTo("#ch5-header", {{ opacity: 0.72, y: 12 }}, {{ opacity: 1, y: 0, duration: 0.35, ease: "power3.out" }}, 0);
    tl.fromTo("#ch5-sweep-fill", {{ scaleX: 0.04 }}, {{ scaleX: 1, duration: {t_close:.3f}, ease: "none" }}, 0);
    tl.fromTo(["#ch5-c1", "#ch5-c2", "#ch5-c3", "#ch5-c4"], {{ opacity: 0.45, y: 12, scale: 1 }}, {{ opacity: 0.45, y: 12, scale: 1, duration: 0.01 }}, 0);

    // Sequential spotlight choreography across ch5_01 so every card pulses alive cleanly
    tl.to("#ch5-c1", {{ opacity: 1, y: -6, scale: 1.02, borderColor: "#4FD1A5", duration: 0.48, ease: "power3.out" }}, {s1:.3f});
    tl.to("#ch5-c1", {{ scale: 1.0, y: 0, duration: 0.40, ease: "power2.out" }}, {s2:.3f});
    tl.to("#ch5-c2", {{ opacity: 1, y: -6, scale: 1.02, borderColor: "#4FD1A5", duration: 0.48, ease: "power3.out" }}, {s2:.3f});
    tl.to("#ch5-c2", {{ scale: 1.0, y: 0, duration: 0.40, ease: "power2.out" }}, {s3:.3f});
    tl.to("#ch5-c3", {{ opacity: 1, y: -6, scale: 1.02, borderColor: "#4FD1A5", duration: 0.48, ease: "power3.out" }}, {s3:.3f});
    tl.to("#ch5-c3", {{ scale: 1.0, y: 0, duration: 0.40, ease: "power2.out" }}, {s4:.3f});
    tl.to("#ch5-c4", {{ opacity: 1, y: -6, scale: 1.02, borderColor: "#FF6B73", duration: 0.48, ease: "power3.out" }}, {s4:.3f});

    // Cross-dissolve into Clean Broadcast End Card Hold (>= 4.2s silent hold after final word)
    tl.to("#ch5-ledger", {{ autoAlpha: 0, duration: 0.40, ease: "power2.inOut" }}, {t_close:.3f});
    tl.to("#ch5-endcard", {{ autoAlpha: 1, scale: 1, duration: 0.48, ease: "power3.out" }}, {t_close + 0.12:.3f});
    tl.fromTo("#ch5-end-crest", {{ scale: 0.96 }}, {{ scale: 1.04, duration: {end_hold_dur:.3f}, ease: "none" }}, {t_close + 0.20:.3f});

    window.__timelines = window.__timelines || {{}};
    window.__timelines["ch5"] = tl;
  </script>
</template>
"""
    (COMPS / "ch5_jetbrains_close.html").write_text(content, encoding="utf-8")


def write_captions(data: dict) -> None:
    blocks = []
    tweens = []
    for idx, b in enumerate(data["beats"]):
        cid = f"cap-{idx:02d}"
        inner_id = f"cap-in-{idx:02d}"
        start = b["start"]
        dur = max(0.4, b["duration"])
        fade_out_t = round(start + max(0.2, dur - 0.18), 3)
        text_esc = html.escape(b["caption"])
        blocks.append(
            f"""      <div id="{cid}" class="clip cap-slot" data-start="{start:.3f}" data-duration="{dur:.3f}" data-track-index="0" data-layout-allow-caption-zone="true">
        <div id="{inner_id}" class="cap-pill">{text_esc}</div>
      </div>"""
        )
        tweens.append(
            f'    tl.fromTo("#{inner_id}", {{ opacity: 0, y: 8 }}, {{ opacity: 1, y: 0, duration: 0.16, ease: "power2.out" }}, {start:.3f});'
        )
        tweens.append(
            f'    tl.to("#{inner_id}", {{ opacity: 0, duration: 0.14, ease: "power1.in" }}, {fade_out_t:.3f});'
        )

    content = f"""<template>
  <style>
{FONT_FACE_CSS}
    #root {{
      position: absolute;
      inset: 0;
      pointer-events: none;
      overflow: hidden;
    }}
    /* Dedicated bottom caption strip: y=996..1064 (zero overlap with y<=976 browser stage!) */
    .cap-slot {{
      position: absolute;
      left: 0;
      right: 0;
      bottom: 16px;
      height: 70px;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0 192px;
    }}
    .cap-pill {{
      padding: 13px 30px;
      border-radius: 12px;
      background: rgba(11, 18, 32, 0.94);
      border: 1.5px solid rgba(79, 209, 165, 0.48);
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.62);
      font-family: 'Archivo', sans-serif;
      font-size: 30px;
      font-weight: 700;
      line-height: 1.2;
      color: #F8FAFC;
      letter-spacing: 0.01em;
      white-space: nowrap;
    }}
  </style>

  <div id="root" data-composition-id="captions" data-width="1920" data-height="1080">
{chr(10).join(blocks)}
  </div>

  <script>
    const tl = gsap.timeline({{ paused: true }});
{chr(10).join(tweens)}
    window.__timelines = window.__timelines || {{}};
    window.__timelines["captions"] = tl;
  </script>
</template>
"""
    (COMPS / "captions.html").write_text(content, encoding="utf-8")


def main() -> None:
    data = json.loads(TIMELINE_PATH.read_text(encoding="utf-8"))
    COMPS.mkdir(parents=True, exist_ok=True)
    write_index(data)
    write_ch1(data)
    write_ch2(data)
    write_ch3(data)
    write_ch4(data)
    write_ch5(data)
    write_captions(data)
    print(f"Built HyperFrames broadcast project cleanly: {data['total_duration']}s ({len(data['beats'])} beats, 5 chapters).")


if __name__ == "__main__":
    main()
