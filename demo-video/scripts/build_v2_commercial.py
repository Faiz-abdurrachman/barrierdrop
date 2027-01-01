#!/usr/bin/env python3
"""Build Barrierdrop v2 Commercial Launch-Film HyperFrames project (1920x1080, 30fps CFR).

Driven strictly by:
- audio_timeline_v2.json (exact Kokoro 1.03x voice clock)
- clip_markers_v2.json   (exact live click frame timestamps from record_v2_clips.mjs)
"""
from __future__ import annotations

import html
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
COMPS = ROOT / "compositions"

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

CREST_SVG_PARTS = """<svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
  <path class="crest-shield" d="M20 2 L35 9.5 L35 26.5 L20 38 L5 26.5 L5 9.5 Z" fill="#071618" stroke="#4FD1A5" stroke-width="2.1" stroke-linejoin="miter"/>
  <path class="crest-b-left" d="M9.5 12.5 L17.5 12.5 L15.5 27.5 L9.5 23.5 Z" fill="#F3F0E8"/>
  <path class="crest-b-top" d="M23 12.5 L30.5 12.5 L30.5 19.5 L21.5 19.5 Z" fill="#F3F0E8"/>
  <path class="crest-b-red" d="M22.5 22 L30.5 22 L30.5 24 L23.5 29.5 L21 27.5 Z" fill="#E03A42"/>
  <path class="crest-slash" d="M19.5 6.5 L22.5 6.5 L19.2 31.5 L16.2 28.8 Z" fill="#4FD1A5"/>
  <path class="crest-tip" d="M14.5 28.5 L18.5 34 L22.8 29.5 L19 30.8 Z" fill="#4FD1A5"/>
</svg>"""


def clamp_pan(x: float, y: float, scale: float, w: float = 1856.0, h: float = 1044.0) -> tuple[float, float]:
    max_x = max(0.0, (scale - 1.0) * w / 2.0 - 8.0)
    max_y = max(0.0, (scale - 1.0) * h / 2.0 - 8.0)
    return round(max(-max_x, min(max_x, x)), 1), round(max(-max_y, min(max_y, y)), 1)


def beat_map(tl: dict) -> dict[str, dict]:
    return {b["id"]: b for b in tl["beats"]}


def write_index(tl: dict) -> None:
    total = float(tl["total_duration"])
    sc = tl["scenes"]
    scene_files = [
        ("s1", "compositions/s1_hook.html"),
        ("s2", "compositions/s2_promise.html"),
        ("s3", "compositions/s3_wartable.html"),
        ("s4", "compositions/s4_selfscout.html"),
        ("s5", "compositions/s5_proof.html"),
        ("s6", "compositions/s6_endcard.html"),
    ]
    hosts = []
    for sid, src in scene_files:
        s = sc[sid]
        hosts.append(f"""      <div
        id="{sid}"
        class="clip scene-host"{" data-hold-ok" if sid == "s6" else ""}
        data-composition-id="{sid}"
        data-composition-src="{src}"
        data-start="{s['start']:.3f}"
        data-duration="{s['duration']:.3f}"
        data-track-index="1"
        data-track-kind="graphics"
        data-width="1920"
        data-height="1080"
        style="z-index: 10;"
      ></div>""")

    html_out = f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <title>Barrierdrop - Commercial Launch Film (Cloud9 x JetBrains 2026)</title>
    <script src="assets/gsap.min.js"></script>
    <style>
{FONT_FACE_CSS}
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{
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
{chr(10).join(hosts)}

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
        id="master_v2"
        class="clip"
        src="assets/master_v2.mp3"
        data-start="0"
        data-duration="{total:.3f}"
        data-volume="1.0"
        data-track-index="3"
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
    (ROOT / "index.html").write_text(html_out, encoding="utf-8")


def write_s1_hook(tl: dict) -> None:
    """Scene 1: Commercial Blind Spot Hook -> 10-player Radar -> Barrier Split -> Brand Stage Reveal."""
    s = tl["scenes"]["s1"]
    b = beat_map(tl)
    dur = float(s["duration"])
    t_b2 = round(b["s1_02"]["start"] - s["start"], 3)
    t_split = round(b["s1_03"]["start"] - s["start"] - 0.18, 3)
    t_b3 = round(b["s1_03"]["start"] - s["start"], 3)
    t_out = round(max(t_b3 + 2.0, dur - 0.28), 3)

    # 10 tactical player nodes evenly positioned around a 210px radius ring (SVG 520x520, center 260,260)
    import math
    node_svgs = []
    # Node 0 = top-left observer cam, Nodes 1..9 = hidden off-camera traps
    for i in range(10):
        ang = math.radians(-126 + i * 36)
        cx = round(260 + 190 * math.cos(ang), 1)
        cy = round(260 + 190 * math.sin(ang), 1)
        if i == 0:
            # Observer camera cone + bright ivory node
            node_svgs.append(f"""
          <g id="node-cam">
            <path d="M {cx} {cy} L 235 235 L 285 210 Z" fill="rgba(79,209,165,0.22)" />
            <circle cx="{cx}" cy="{cy}" r="22" fill="rgba(243,240,232,0.14)" stroke="#F3F0E8" stroke-width="2" />
            <circle cx="{cx}" cy="{cy}" r="9" fill="#F3F0E8" />
          </g>""")
        else:
            trap_col = "#E03A42" if i % 2 == 1 else "#4FD1A5"
            node_svgs.append(f"""
          <g class="hidden-node" id="node-{i}">
            <circle class="node-ring" cx="{cx}" cy="{cy}" r="20" fill="none" stroke="{trap_col}" stroke-width="2" opacity="0" />
            <circle class="node-core" cx="{cx}" cy="{cy}" r="8" fill="#1C3438" stroke="#2D4D52" stroke-width="1.5" />
            <circle class="node-lit" cx="{cx}" cy="{cy}" r="9" fill="{trap_col}" opacity="0" />
            <line class="node-ray" x1="{cx}" y1="{cy}" x2="260" y2="260" stroke="{trap_col}" stroke-width="1.4" stroke-dasharray="4 6" opacity="0" />
          </g>""")

    letters = "".join(
        f'<span class="bd-ch">{ch}</span>' for ch in "BARRIERDROP"
    )

    content = f"""<template>
  <style>
{FONT_FACE_CSS}
    #root {{
      position: absolute;
      inset: 0;
      width: 1920px;
      height: 1080px;
      overflow: hidden;
      background: #061012;
      color: #F3F0E8;
      font-family: 'Archivo', sans-serif;
    }}
    .bp-grid {{
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(rgba(79,209,165,0.045) 1px, transparent 1px),
        linear-gradient(90deg, rgba(79,209,165,0.045) 1px, transparent 1px);
      background-size: 64px 64px;
    }}
    /* Part A: Buy-phase radar hook (clean optical center, visible cleanly at Frame 0!) */
    #phase-hook {{
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      z-index: 12;
    }}
    .eyebrow {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 28px;
      font-weight: 700;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: #4FD1A5;
      margin-bottom: 24px;
    }}
    .radar-wrap {{
      position: relative;
      width: 520px;
      height: 520px;
      display: flex;
      align-items: center;
      justify-content: center;
    }}
    .radar-svg {{
      width: 520px;
      height: 520px;
    }}
    .radar-label {{
      position: absolute;
      top: 50%;
      left: 50%;
      margin-left: -132px;
      margin-top: -22px;
      width: 264px;
      height: 44px;
      line-height: 44px;
      text-align: center;
      background: #061012;
      border: 1.5px solid rgba(79, 209, 165, 0.45);
      border-radius: 999px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 22px;
      font-weight: 700;
      letter-spacing: 0.12em;
      color: #CFE3E5;
      text-transform: uppercase;
      z-index: 8;
    }}
    #barrier-beam {{
      position: absolute;
      left: 160px;
      right: 160px;
      top: 540px;
      height: 3px;
      background: linear-gradient(90deg, transparent, #4FD1A5 18%, #A6F2D9 50%, #4FD1A5 82%, transparent);
      box-shadow: 0 0 28px rgba(79,209,165,0.65);
      z-index: 25;
    }}
    .hook-headline {{
      margin-top: 26px;
      display: flex;
      align-items: baseline;
      justify-content: center;
      gap: 28px;
      font-family: 'Outfit', sans-serif;
      font-size: 76px;
      font-weight: 700;
      letter-spacing: -0.025em;
      line-height: 1.05;
      white-space: nowrap;
    }}
    #phrase-cam {{
      color: #F3F0E8;
    }}
    #phrase-traps {{
      color: #E03A42;
    }}

    /* Part B: Barrier Split Brand Stage Reveal */
    #phase-brand {{
      position: absolute;
      inset: 0;
      z-index: 15;
      background: #061012;
      overflow: hidden;
    }}
    .brand-bg {{
      position: absolute;
      inset: 0;
      width: 1920px;
      height: 1080px;
      object-fit: cover;
      opacity: 0.22;
    }}
    .brand-vignette {{
      position: absolute;
      inset: 0;
      background:
        radial-gradient(circle at 30% 50%, rgba(79,209,165,0.12) 0%, rgba(6,16,18,0.88) 62%),
        linear-gradient(90deg, rgba(6,16,18,0.96) 0%, rgba(6,16,18,0.74) 56%, rgba(6,16,18,0.38) 100%);
    }}
    .strategist-art {{
      position: absolute;
      right: 54px;
      bottom: 0;
      height: 980px;
      width: auto;
      object-fit: contain;
      z-index: 16;
    }}
    .brand-copy {{
      position: absolute;
      left: 136px;
      top: 230px;
      width: 1040px;
      z-index: 20;
    }}
    .brand-tag {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 28px;
      font-weight: 700;
      letter-spacing: 0.2em;
      color: #4FD1A5;
      text-transform: uppercase;
      margin-bottom: 28px;
    }}
    .lockup-row {{
      display: flex;
      align-items: center;
      gap: 28px;
      margin-bottom: 28px;
    }}
    .crest-box {{
      width: 96px;
      height: 96px;
      flex-shrink: 0;
    }}
    .wordmark {{
      font-family: 'Outfit', sans-serif;
      font-size: 92px;
      font-weight: 800;
      letter-spacing: 0.04em;
      line-height: 1;
      color: #F3F0E8;
      display: flex;
    }}
    .bd-ch {{
      display: inline-block;
    }}
    .brand-sub {{
      font-family: 'Archivo', sans-serif;
      font-size: 34px;
      font-weight: 500;
      line-height: 1.35;
      color: #D0DEDE;
      max-width: 820px;
      margin-bottom: 52px;
    }}
    .metric-row {{
      display: flex;
      gap: 24px;
    }}
    .metric-pill {{
      background: rgba(11, 27, 30, 0.92);
      border: 1.5px solid rgba(79, 209, 165, 0.35);
      border-radius: 12px;
      padding: 22px 30px;
      min-width: 240px;
    }}
    .metric-val {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 46px;
      font-weight: 700;
      line-height: 1.05;
      color: #4FD1A5;
      margin-bottom: 6px;
    }}
    .metric-val.ivory {{ color: #F3F0E8; }}
    .metric-val.red {{ color: #E03A42; }}
    .metric-lbl {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 28px;
      font-weight: 600;
      letter-spacing: 0.14em;
      color: #A8C0C3;
      text-transform: uppercase;
    }}

    /* Barrier Split Aperture Doors */
    .split-door {{
      position: absolute;
      left: 0;
      width: 1920px;
      height: 540px;
      background: #061012;
      z-index: 22;
      pointer-events: none;
    }}
    #door-top {{ top: 0; border-bottom: 2px solid rgba(79,209,165,0.65); }}
    #door-bot {{ top: 540px; border-top: 2px solid rgba(79,209,165,0.65); }}
  </style>

  <div id="root" data-composition-id="s1" data-width="1920" data-height="1080">
    <div class="bp-grid" data-layout-allow-overlap></div>

    <!-- Part A: Frame 0 Buy-Phase Radar Hook -->
    <div id="phase-hook">
      <div class="eyebrow" id="hook-eye">CLOUD9 × JETBRAINS 2026  ·  BUY-PHASE BLIND SPOT</div>
      <div class="radar-wrap">
        <svg class="radar-svg" viewBox="0 0 520 520" fill="none" aria-hidden="true">
          <circle cx="260" cy="260" r="236" stroke="rgba(79,209,165,0.16)" stroke-width="1.5" />
          <circle cx="260" cy="260" r="190" stroke="rgba(79,209,165,0.28)" stroke-width="1.5" stroke-dasharray="6 8" />
          <circle cx="260" cy="260" r="96" stroke="rgba(243,240,232,0.12)" stroke-width="1.2" />
          <line x1="24" y1="260" x2="496" y2="260" stroke="rgba(79,209,165,0.18)" stroke-width="1.2" />
          <line x1="260" y1="24" x2="260" y2="496" stroke="rgba(79,209,165,0.12)" stroke-width="1.2" />
          {"".join(node_svgs)}
        </svg>
        <div class="radar-label" id="radar-status" data-layout-ignore data-layout-allow-occlusion>OBSERVER: 1 / 10</div>
      </div>
      <div class="hook-headline">
        <span id="phrase-cam">1 camera.</span>
        <span id="phrase-traps">9 unseen traps.</span>
      </div>
    </div>

    <div id="barrier-beam" data-layout-allow-overlap></div>

    <!-- Part B: Hero Brand Reveal (behind barrier split) -->
    <div id="phase-brand" data-layout-allow-overlap data-layout-allow-overflow>
      <img class="brand-bg" src="assets/hero-world-bg.webp" alt="" data-layout-allow-overlap />
      <div class="brand-vignette" data-layout-allow-overlap></div>
      <img class="strategist-art" id="strat-art" src="assets/hero-strategist-cutout.webp" alt="" data-layout-allow-overlap />
      <div class="brand-copy" data-layout-allow-overlap>
        <div class="brand-tag" id="brand-tag">VALORANT · GAME CHANGERS TACTICAL BRIEF ENGINE</div>
        <div class="lockup-row">
          <div class="crest-box" id="brand-crest">{CREST_SVG_PARTS}</div>
          <div class="wordmark" id="brand-wordmark">{letters}</div>
        </div>
        <div class="brand-sub" id="brand-sub">1,983 pro GRID games distilled into three honest match rules before stage.</div>
        <div class="metric-row">
          <div class="metric-pill" id="mp-1">
            <div class="metric-val">1,983</div>
            <div class="metric-lbl">Pro Games</div>
          </div>
          <div class="metric-pill" id="mp-2">
            <div class="metric-val ivory">40,601</div>
            <div class="metric-lbl">Rounds</div>
          </div>
          <div class="metric-pill" id="mp-3">
            <div class="metric-val red">13</div>
            <div class="metric-lbl">60cm Maps</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Aperture Split Doors -->
    <div class="split-door" id="door-top" data-layout-allow-overlap data-layout-allow-overflow></div>
    <div class="split-door" id="door-bot" data-layout-allow-overlap data-layout-allow-overflow></div>
  </div>

  <script>
    const tl = gsap.timeline({{ paused: true }});

    // Deterministic initial states (Frame 0 is razor-sharp & immediately readable!)
    gsap.set('#phrase-cam', {{ x: 274, opacity: 1 }});
    gsap.set('#phrase-traps', {{ opacity: 0, filter: 'blur(10px)', x: 24 }});
    gsap.set('#barrier-beam', {{ scaleX: 0.25, opacity: 0.55 }});
    gsap.set('#phase-brand', {{ autoAlpha: 0 }});
    gsap.set('#door-top', {{ autoAlpha: 0, y: 0 }});
    gsap.set('#door-bot', {{ autoAlpha: 0, y: 0 }});
    gsap.set('#strat-art', {{ x: 54, opacity: 0 }});
    gsap.set('#brand-tag', {{ opacity: 0, filter: 'blur(6px)' }});
    gsap.set('#brand-crest', {{ scale: 0.82, opacity: 0 }});
    gsap.set('.bd-ch', {{ opacity: 0, filter: 'blur(8px)', y: 12 }});
    gsap.set('#brand-sub', {{ opacity: 0, filter: 'blur(6px)' }});
    gsap.set('.metric-pill', {{ opacity: 0, y: 22 }});

    // Subtle radar beam expansion while beat 1 speaks ("During VALORANT buy phase, broadcasts watch one player.")
    tl.to('#barrier-beam', {{ scaleX: 0.85, opacity: 0.9, duration: 1.4, ease: 'expo.out' }}, 0.4);

    // Beat 2: "Open the line" -> "1 camera." glides left as "9 unseen traps." sharpens into crimson + 9 nodes ignite!
    tl.to('#phrase-cam', {{ x: 0, duration: 0.48, ease: 'expo.out' }}, {t_b2:.3f});
    tl.to('#phrase-traps', {{ opacity: 1, filter: 'blur(0px)', x: 0, duration: 0.36, ease: 'expo.out' }}, {t_b2 + 0.14:.3f});
    tl.to('.node-lit', {{ opacity: 1, duration: 0.18, stagger: 0.085, ease: 'power3.out' }}, {t_b2 + 0.18:.3f});
    tl.to('.node-ring', {{ opacity: 0.85, duration: 0.24, stagger: 0.085, ease: 'power3.out' }}, {t_b2 + 0.18:.3f});
    tl.to('.node-ray', {{ opacity: 0.35, duration: 0.26, stagger: 0.085, ease: 'power2.out' }}, {t_b2 + 0.24:.3f});
    tl.to('#barrier-beam', {{ scaleX: 1.0, opacity: 1, duration: 0.55, ease: 'power2.inOut' }}, {t_split - 0.65:.3f});

    // Transition #1: Barrier Drop Aperture Split -> Reveals Hero Brand Stage!
    tl.set(['#door-top', '#door-bot'], {{ autoAlpha: 1 }}, {t_split - 0.04:.3f});
    tl.set('#phase-hook', {{ autoAlpha: 0 }}, {t_split:.3f});
    tl.set('#phase-brand', {{ autoAlpha: 1 }}, {t_split:.3f});
    tl.to('#barrier-beam', {{ scaleX: 1.15, opacity: 0, duration: 0.26, ease: 'power3.in' }}, {t_split:.3f});
    tl.to('#door-top', {{ y: -560, duration: 0.44, ease: 'expo.out' }}, {t_split:.3f});
    tl.to('#door-bot', {{ y: 560, duration: 0.44, ease: 'expo.out' }}, {t_split:.3f});
    tl.set(['#door-top', '#door-bot'], {{ autoAlpha: 0 }}, {t_split + 0.46:.3f});

    // Hero Brand Reveal (staggered crisp commercial cadence -> dead still once landed!)
    tl.to('#strat-art', {{ x: 0, opacity: 0.94, duration: 0.72, ease: 'expo.out' }}, {t_split + 0.08:.3f});
    tl.to('#brand-tag', {{ opacity: 1, filter: 'blur(0px)', duration: 0.28, ease: 'power3.out' }}, {t_split + 0.14:.3f});
    tl.to('#brand-crest', {{ scale: 1, opacity: 1, duration: 0.42, ease: 'expo.out' }}, {t_split + 0.16:.3f});
    tl.to('.bd-ch', {{ opacity: 1, filter: 'blur(0px)', y: 0, duration: 0.22, stagger: 0.032, ease: 'expo.out' }}, {t_split + 0.22:.3f});
    tl.to('#brand-sub', {{ opacity: 1, filter: 'blur(0px)', duration: 0.34, ease: 'power3.out' }}, {t_split + 0.62:.3f});
    tl.to('#mp-1', {{ opacity: 1, y: 0, duration: 0.48, ease: 'expo.out' }}, {t_b3 + 2.55:.3f});
    tl.to('#mp-2', {{ opacity: 1, y: 0, duration: 0.48, ease: 'expo.out' }}, {t_b3 + 4.45:.3f});
    tl.to('#mp-3', {{ opacity: 1, y: 0, duration: 0.48, ease: 'expo.out' }}, {t_b3 + 6.35:.3f});

    // Clean exit lead-in right before Scene 2 Ivory Flood
    tl.to('#phase-brand', {{ opacity: 0.45, duration: 0.22, ease: 'power3.in' }}, {t_out:.3f});

    window.__timelines = window.__timelines || {{}};
    window.__timelines["s1"] = tl;
    tl.seek(0);
  </script>
</template>
"""
    (COMPS / "s1_hook.html").write_text(content, encoding="utf-8")


def write_s2_promise(tl: dict) -> None:
    """Scene 2: Editorial Ivory Colour Flood -> 3-Step Rhythm -> Matchup Pill Morphs Into World."""
    s = tl["scenes"]["s2"]
    b = beat_map(tl)
    dur = float(s["duration"])
    t_b2 = round(b["s2_02"]["start"] - s["start"], 3)
    t_morph = round(dur - 0.62, 3)

    headline_words = ["Pick", "any", "rival.", "Get", "3", "honest", "rules."]
    word_spans = " ".join(
        f'<span class="hw{" accent" if w in ("3", "honest") else ""}">{w}</span>'
        for w in headline_words
    )

    content = f"""<template>
  <style>
{FONT_FACE_CSS}
    #root {{
      position: absolute;
      inset: 0;
      width: 1920px;
      height: 1080px;
      overflow: hidden;
      background: #061012;
      font-family: 'Archivo', sans-serif;
    }}
    #ivory-stage {{
      position: absolute;
      inset: 0;
      width: 1920px;
      height: 1080px;
      background: #F3F0E8;
      color: #071618;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 88px 140px;
      z-index: 10;
    }}
    .top-kicker {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 28px;
      font-weight: 700;
      letter-spacing: 0.2em;
      text-transform: uppercase;
      color: #0F6A51;
      margin-bottom: 24px;
    }}
    .ed-headline {{
      font-family: 'Outfit', sans-serif;
      font-size: 78px;
      font-weight: 700;
      letter-spacing: -0.025em;
      line-height: 1.08;
      text-align: center;
      margin-bottom: 64px;
      white-space: nowrap;
    }}
    .hw {{
      display: inline-block;
      color: #A7B0AE;
      margin: 0 7px;
    }}
    .steps-row {{
      display: flex;
      align-items: stretch;
      justify-content: center;
      gap: 36px;
      width: 100%;
      max-width: 1520px;
      margin-bottom: 64px;
    }}
    .step-col {{
      flex: 1;
      border-top: 3px solid #071618;
      padding-top: 24px;
    }}
    .step-num {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 28px;
      font-weight: 700;
      color: #0F6A51;
      letter-spacing: 0.16em;
      margin-bottom: 10px;
    }}
    .step-title {{
      font-family: 'Outfit', sans-serif;
      font-size: 38px;
      font-weight: 700;
      color: #071618;
      margin-bottom: 10px;
    }}
    .step-desc {{
      font-family: 'Archivo', sans-serif;
      font-size: 29px;
      font-weight: 500;
      color: #34494C;
      line-height: 1.35;
    }}

    /* Matchup Selector Pill -> Object Becomes The World Portal */
    #matchup-pill {{
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 24px;
      background: #061012;
      color: #F3F0E8;
      border-radius: 999px;
      padding: 24px 52px;
      box-shadow: 0 24px 60px rgba(6,16,18,0.22);
      z-index: 20;
    }}
    .pill-dot {{
      width: 14px;
      height: 14px;
      border-radius: 999px;
      background: #4FD1A5;
    }}
    .pill-text {{
      font-family: 'Outfit', sans-serif;
      font-size: 34px;
      font-weight: 700;
      letter-spacing: -0.01em;
      color: #F3F0E8;
      white-space: nowrap;
    }}
    .pill-meta {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 29px;
      font-weight: 700;
      color: #4FD1A5;
      letter-spacing: 0.08em;
      white-space: nowrap;
    }}
    /* Full-frame obsidian portal expanding out from matchup pill */
    #world-portal {{
      position: absolute;
      left: 50%;
      top: 790px;
      width: 780px;
      height: 92px;
      margin-left: -390px;
      margin-top: -46px;
      background: #061012;
      border-radius: 999px;
      z-index: 30;
      pointer-events: none;
    }}
  </style>

  <div id="root" data-composition-id="s2" data-width="1920" data-height="1080">
    <div id="ivory-stage" data-layout-allow-overflow>
      <div class="top-kicker" id="s2-kicker">END-TO-END WORKFLOW · UNDER 2 MINUTES</div>
      <div class="ed-headline" id="s2-headline">{word_spans}</div>

      <div class="steps-row" id="s2-steps">
        <div class="step-col" id="st-1">
          <div class="step-num">STEP 01</div>
          <div class="step-title">Lock Matchup</div>
          <div class="step-desc">38 pro teams across 13 original 60cm maps.</div>
        </div>
        <div class="step-col" id="st-2">
          <div class="step-num">STEP 02</div>
          <div class="step-title">Isolate 3 Rules</div>
          <div class="step-desc">Buy-phase traps, 3D aim rays &amp; Operator triggers.</div>
        </div>
        <div class="step-col" id="st-3">
          <div class="step-num">STEP 03</div>
          <div class="step-title">Ship Stage Card</div>
          <div class="step-desc">Export to Discord, Markdown, or 1-page print.</div>
        </div>
      </div>

      <div id="matchup-pill">
        <div class="pill-dot"></div>
        <div class="pill-text">FlyQuest Red  ×  Haven</div>
        <div class="pill-meta">5HZ LIVE BRIEF →</div>
      </div>
    </div>

    <div id="world-portal" data-layout-allow-overlap data-layout-allow-overflow></div>
  </div>

  <script>
    const tl = gsap.timeline({{ paused: true }});

    // Transition #2: Editorial Ivory Colour Flood from bottom
    gsap.set('#ivory-stage', {{ y: 1080 }});
    gsap.set('#s2-kicker', {{ opacity: 0 }});
    gsap.set('.step-col', {{ opacity: 0, y: 20 }});
    gsap.set('#matchup-pill', {{ opacity: 0, scaleX: 0.42, filter: 'blur(8px)' }});
    gsap.set('#world-portal', {{ autoAlpha: 0, scaleX: 1, scaleY: 1, borderRadius: '999px' }});

    tl.to('#ivory-stage', {{ y: 0, duration: 0.46, ease: 'power2.inOut' }}, 0.0);
    tl.to('#s2-kicker', {{ opacity: 1, duration: 0.24, ease: 'power2.out' }}, 0.34);

    // Word-by-word ink transition (grey -> crisp obsidian/emerald, dead-still positions!)
    tl.to('.hw:not(.accent)', {{ color: '#071618', duration: 0.14, stagger: 0.085, ease: 'power2.out' }}, 0.42);
    tl.to('.hw.accent', {{ color: '#0F6A51', duration: 0.16, stagger: 0.09, ease: 'power2.out' }}, 0.72);

    // 3 clean workflow columns stagger cleanly
    tl.to('.step-col', {{ opacity: 1, y: 0, duration: 0.42, stagger: 0.13, ease: 'expo.out' }}, 1.15);

    // Beat 2: Matchup Selector Pill morphs wide cleanly!
    tl.to('#matchup-pill', {{ opacity: 1, scaleX: 1, filter: 'blur(0px)', duration: 0.36, ease: 'power3.out' }}, {t_b2:.3f});

    // Transition #3: Object Becomes The World (pill grows past 1920x1080 -> launches Live War-Table!)
    tl.set('#world-portal', {{ autoAlpha: 1 }}, {t_morph:.3f});
    tl.to(['#s2-kicker', '#s2-headline', '#s2-steps'], {{ opacity: 0, filter: 'blur(12px)', duration: 0.28, ease: 'power2.in' }}, {t_morph:.3f});
    tl.to('#matchup-pill', {{ opacity: 0, duration: 0.16, ease: 'power2.in' }}, {t_morph + 0.05:.3f});
    tl.to('#world-portal', {{
      scaleX: 2.8,
      scaleY: 19.0,
      y: -260,
      borderRadius: '0px',
      duration: 0.56,
      ease: 'power2.inOut'
    }}, {t_morph + 0.04:.3f});

    window.__timelines = window.__timelines || {{}};
    window.__timelines["s2"] = tl;
    tl.seek(0);
  </script>
</template>
"""
    (COMPS / "s2_promise.html").write_text(content, encoding="utf-8")


def write_s3_wartable(tl: dict, markers: dict) -> None:
    """Scene 3: Zero-Overlap 3-Band Commercial Stage (Hero Stat Header + 1568x882 Supersampled /brief + Clean Caption Floor)."""
    s = tl["scenes"]["s3"]
    b = beat_map(tl)
    dur = float(s["duration"])
    m = markers.get("clip_v2_brief", {}).get("markers", {})

    BRIEF_RATE = 1.20
    t_r1 = round(m.get("click_rule1", 3.6) / BRIEF_RATE, 3)
    t_r2 = round(m.get("click_rule2", 12.2) / BRIEF_RATE, 3)
    t_r3 = round(m.get("click_rule3", 21.8) / BRIEF_RATE, 3)
    t_r4 = round(m.get("click_vod_drawer", 34.2) / BRIEF_RATE, 3)
    t_print = 37.55
    vid_dur = round(min(dur, markers.get("clip_v2_brief", {}).get("duration", 47.4) / BRIEF_RATE - 0.1), 3)

    p1x, p1y = clamp_pan(44, -14, 1.05, 1568.0, 882.0)
    p2x, p2y = clamp_pan(-38, 10, 1.05, 1568.0, 882.0)
    p3x, p3y = clamp_pan(-44, -18, 1.05, 1568.0, 882.0)

    content = f"""<template>
  <style>
{FONT_FACE_CSS}
    #root {{
      position: absolute;
      inset: 0;
      width: 1920px;
      height: 1080px;
      overflow: hidden;
      background: #061012;
      font-family: 'Archivo', sans-serif;
    }}
    /* Band 1: Dedicated Commercial Header Strip (0..104px, ZERO overlap with live app!) */
    .top-band {{
      position: absolute;
      left: 176px;
      right: 176px;
      top: 24px;
      height: 68px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      z-index: 30;
    }}
    .band-left {{
      display: flex;
      align-items: center;
      gap: 14px;
    }}
    .live-dot {{
      width: 12px;
      height: 12px;
      border-radius: 999px;
      background: #4FD1A5;
      box-shadow: 0 0 14px rgba(79, 209, 165, 0.8);
    }}
    .band-kicker {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 21px;
      font-weight: 700;
      letter-spacing: 0.14em;
      color: #B4C8CA;
      text-transform: uppercase;
    }}
    .callout-slot {{
      position: relative;
      height: 64px;
      width: 1020px;
    }}
    .callout-strip {{
      position: absolute;
      right: 0;
      top: 0;
      height: 64px;
      display: flex;
      align-items: center;
      gap: 20px;
      background: #0B1B1E;
      border: 1.5px solid rgba(79, 209, 165, 0.48);
      border-left: 6px solid #4FD1A5;
      border-radius: 10px;
      padding: 0 26px;
      white-space: nowrap;
    }}
    .callout-strip.crimson {{
      border-color: rgba(224, 58, 66, 0.58);
      border-left-color: #E03A42;
      background: #170C0E;
    }}
    .cs-tag {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 19px;
      font-weight: 700;
      letter-spacing: 0.14em;
      color: #4FD1A5;
      text-transform: uppercase;
    }}
    .callout-strip.crimson .cs-tag {{ color: #FF7B82; }}
    .cs-val {{
      font-family: 'Outfit', sans-serif;
      font-size: 36px;
      font-weight: 800;
      color: #F3F0E8;
      letter-spacing: -0.01em;
    }}
    .cs-sub {{
      font-family: 'Archivo', sans-serif;
      font-size: 28px;
      font-weight: 500;
      color: #CBE0E2;
    }}

    /* Band 2: Supersampled 1568x882 (exact 16:9) Live Production Stage */
    .stage-frame {{
      position: absolute;
      left: 176px;
      top: 104px;
      width: 1568px;
      height: 882px;
      border-radius: 14px;
      overflow: hidden;
      border: 1.5px solid rgba(79, 209, 165, 0.28);
      box-shadow: 0 28px 80px rgba(0, 0, 0, 0.65);
      background: #071417;
    }}
    .cam-stage {{
      width: 1568px;
      height: 882px;
      transform-origin: center center;
    }}
    .live-video {{
      width: 1568px;
      height: 882px;
      object-fit: cover;
      display: block;
    }}

    /* Carry-Across 1-Page Print Card Overlay (centered inside Band 2 so captions stay crystal clear!) */
    #print-overlay {{
      position: absolute;
      left: 176px;
      top: 104px;
      width: 1568px;
      height: 882px;
      border-radius: 14px;
      background: rgba(6, 16, 18, 0.88);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      z-index: 40;
    }}
    .print-pill {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 28px;
      font-weight: 700;
      letter-spacing: 0.12em;
      color: #061012;
      background: #4FD1A5;
      padding: 8px 24px;
      border-radius: 999px;
      margin-bottom: 18px;
      text-transform: uppercase;
    }}
    .print-sheet {{
      width: 1080px;
      height: auto;
      border-radius: 8px;
      box-shadow: 0 28px 80px rgba(0, 0, 0, 0.72);
      border: 2px solid rgba(243, 240, 232, 0.35);
    }}
  </style>

  <div id="root" data-composition-id="s3" data-width="1920" data-height="1080">
    <div class="top-band">
      <div class="band-left">
        <div class="live-dot"></div>
        <div class="band-kicker" style="white-space:nowrap;" data-layout-ignore>LIVE WAR-TABLE · HAVEN 5HZ</div>
      </div>
      <div class="callout-slot" data-layout-allow-overlap>
        <div class="callout-strip" id="cc-1">
          <span class="cs-tag" data-layout-ignore>RULE 01</span>
          <span class="cs-val">98.6%</span>
          <span class="cs-sub">Site A left open (2/140 rds)</span>
        </div>
        <div class="callout-strip" id="cc-2">
          <span class="cs-tag" data-layout-ignore>RULE 02</span>
          <span class="cs-val">3D RAYS</span>
          <span class="cs-sub">Class D smokes refuse fake dots</span>
        </div>
        <div class="callout-strip crimson" id="cc-3">
          <span class="cs-tag" data-layout-ignore>RULE 03</span>
          <span class="cs-val">71.1% OP</span>
          <span class="cs-sub">At 35k+ bank · +36.3 pp swing</span>
        </div>
        <div class="callout-strip" id="cc-4">
          <span class="cs-tag" data-layout-ignore>VERIFY</span>
          <span class="cs-val">2 CLICKS</span>
          <span class="cs-sub">VOD tags + 5-step Coach Guide</span>
        </div>
        <div class="callout-strip" id="cc-5">
          <span class="cs-tag" data-layout-ignore>EXPORT</span>
          <span class="cs-val">1-PAGE</span>
          <span class="cs-sub">Discord · Markdown · Stage Print</span>
        </div>
      </div>
    </div>

    <div class="stage-frame" id="s3-frame" data-layout-allow-overflow>
      <div class="cam-stage" id="s3-cam">
        <video
          id="vid-brief"
          class="clip live-video"
          src="assets/clip_v2_brief.mp4"
          data-start="0"
          data-duration="{vid_dur:.3f}"
          data-playback-rate="1.2"
          muted
        ></video>
      </div>
    </div>

    <div id="print-overlay" data-layout-allow-overlap>
      <div class="print-pill" id="print-pill">INK-SAVER 1-PAGE LANDSCAPE STAGE CARD</div>
      <img class="print-sheet" id="print-sheet" src="assets/print-coach-card.png" alt="1-Page Stage Print Card" />
    </div>
  </div>

  <script>
    const tl = gsap.timeline({{ paused: true }});

    gsap.set('#s3-frame', {{ scale: 1.035, opacity: 0.25, filter: 'blur(8px)' }});
    gsap.set('#s3-cam', {{ scale: 1, x: 0, y: 0 }});
    gsap.set(['#cc-1', '#cc-2', '#cc-3', '#cc-4', '#cc-5'], {{ autoAlpha: 0, y: -10, filter: 'blur(6px)' }});
    gsap.set('#print-overlay', {{ autoAlpha: 0 }});
    gsap.set('#print-sheet', {{ y: 72, scale: 0.94, opacity: 0 }});
    gsap.set('#print-pill', {{ y: -14, opacity: 0 }});

    tl.to('#s3-frame', {{ scale: 1, opacity: 1, filter: 'blur(0px)', duration: 0.45, ease: 'expo.out' }}, 0.0);

    // Rule 01
    tl.to('#cc-1', {{ autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.34, ease: 'expo.out' }}, {t_r1 + 0.1:.3f});
    tl.to('#s3-cam', {{ scale: 1.05, x: {p1x}, y: {p1y}, duration: 0.72, ease: 'power2.inOut' }}, {t_r1 + 0.1:.3f});

    // Rule 02
    tl.to('#cc-1', {{ autoAlpha: 0, filter: 'blur(8px)', duration: 0.18, ease: 'power3.in' }}, {t_r2 - 0.12:.3f});
    tl.to('#cc-2', {{ autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.32, ease: 'expo.out' }}, {t_r2 + 0.1:.3f});
    tl.to('#s3-cam', {{ scale: 1.05, x: {p2x}, y: {p2y}, duration: 0.72, ease: 'power2.inOut' }}, {t_r2 + 0.08:.3f});

    // Rule 03
    tl.to('#cc-2', {{ autoAlpha: 0, filter: 'blur(8px)', duration: 0.18, ease: 'power3.in' }}, {t_r3 - 0.12:.3f});
    tl.to('#cc-3', {{ autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.32, ease: 'expo.out' }}, {t_r3 + 0.1:.3f});
    tl.to('#s3-cam', {{ scale: 1.05, x: {p3x}, y: {p3y}, duration: 0.72, ease: 'power2.inOut' }}, {t_r3 + 0.08:.3f});

    // Verify (VOD + Guide) -> reset zoom to 1.0 for clean full-modal view
    tl.to('#cc-3', {{ autoAlpha: 0, filter: 'blur(8px)', duration: 0.18, ease: 'power3.in' }}, {t_r4 - 0.14:.3f});
    tl.to('#s3-cam', {{ scale: 1.0, x: 0, y: 0, duration: 0.55, ease: 'power2.inOut' }}, {t_r4 - 0.1:.3f});
    tl.to('#cc-4', {{ autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.32, ease: 'expo.out' }}, {t_r4 + 0.12:.3f});

    // Export -> Carry-Across Print Card!
    tl.to('#cc-4', {{ autoAlpha: 0, filter: 'blur(8px)', duration: 0.18, ease: 'power3.in' }}, {t_print - 0.22:.3f});
    tl.to('#cc-5', {{ autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.32, ease: 'expo.out' }}, {t_print - 0.04:.3f});
    tl.to('#print-overlay', {{ autoAlpha: 1, duration: 0.30, ease: 'power2.out' }}, {t_print:.3f});
    tl.to('#print-pill', {{ y: 0, opacity: 1, duration: 0.34, ease: 'expo.out' }}, {t_print + 0.05:.3f});
    tl.to('#print-sheet', {{ y: 0, scale: 1, opacity: 1, duration: 0.50, ease: 'expo.out' }}, {t_print + 0.08:.3f});

    // Outgoing whip into Scene 4
    tl.to('#s3-frame', {{ x: -48, filter: 'blur(8px)', duration: 0.18, ease: 'power3.in' }}, {dur - 0.18:.3f});
    tl.to('#print-overlay', {{ x: -48, filter: 'blur(8px)', duration: 0.18, ease: 'power3.in' }}, {dur - 0.18:.3f});

    window.__timelines = window.__timelines || {{}};
    window.__timelines["s3"] = tl;
    tl.seek(0);
  </script>
</template>
"""
    (COMPS / "s3_wartable.html").write_text(content, encoding="utf-8")


def write_s4_selfscout(tl: dict, markers: dict) -> None:
    """Scene 4: Zero-Overlap 3-Band Stage -> Cloud9 Self-Scout (91.4% Site C) -> Summit Hard Refusal Flip."""
    s = tl["scenes"]["s4"]
    b = beat_map(tl)
    dur = float(s["duration"])
    m = markers.get("clip_v2_selfscout", {}).get("markers", {})
    t_sum = round(m.get("click_summit_refused", b["s4_02"]["start"] - s["start"] + 0.5), 3)

    content = f"""<template>
  <style>
{FONT_FACE_CSS}
    #root {{
      position: absolute;
      inset: 0;
      width: 1920px;
      height: 1080px;
      overflow: hidden;
      background: #061012;
      font-family: 'Archivo', sans-serif;
    }}
    .top-band {{
      position: absolute;
      left: 176px;
      right: 176px;
      top: 24px;
      height: 68px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      z-index: 30;
    }}
    .band-left {{
      display: flex;
      align-items: center;
      gap: 14px;
    }}
    .live-dot {{
      width: 12px;
      height: 12px;
      border-radius: 999px;
      background: #4FD1A5;
    }}
    .band-kicker {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 21px;
      font-weight: 700;
      letter-spacing: 0.14em;
      color: #B4C8CA;
      text-transform: uppercase;
    }}
    .callout-slot {{
      position: relative;
      height: 64px;
      width: 1020px;
    }}
    .callout-strip {{
      position: absolute;
      right: 0;
      top: 0;
      height: 64px;
      display: flex;
      align-items: center;
      gap: 20px;
      background: #0B1B1E;
      border: 1.5px solid rgba(79, 209, 165, 0.48);
      border-left: 6px solid #4FD1A5;
      border-radius: 10px;
      padding: 0 26px;
      white-space: nowrap;
    }}
    .callout-strip.crimson {{
      border-color: rgba(224, 58, 66, 0.68);
      border-left-color: #E03A42;
      background: #1B0A0D;
    }}
    .cs-tag {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 19px;
      font-weight: 700;
      letter-spacing: 0.14em;
      color: #4FD1A5;
      text-transform: uppercase;
    }}
    .callout-strip.crimson .cs-tag {{ color: #FF7B82; }}
    .cs-val {{
      font-family: 'Outfit', sans-serif;
      font-size: 36px;
      font-weight: 800;
      color: #F3F0E8;
      letter-spacing: -0.01em;
    }}
    .cs-sub {{
      font-family: 'Archivo', sans-serif;
      font-size: 28px;
      font-weight: 500;
      color: #CBE0E2;
    }}
    .stage-frame {{
      position: absolute;
      left: 176px;
      top: 104px;
      width: 1568px;
      height: 882px;
      border-radius: 14px;
      overflow: hidden;
      border: 1.5px solid rgba(79, 209, 165, 0.28);
      box-shadow: 0 28px 80px rgba(0, 0, 0, 0.65);
      background: #071417;
    }}
    .live-video {{
      width: 1568px;
      height: 882px;
      object-fit: cover;
      display: block;
    }}
    #crimson-flash {{
      position: absolute;
      inset: 0;
      box-shadow: inset 0 0 90px rgba(224, 58, 66, 0.48);
      border: 3px solid rgba(224, 58, 66, 0.8);
      border-radius: 14px;
      pointer-events: none;
      z-index: 25;
    }}
    #dip-veil {{
      position: absolute;
      inset: 0;
      background: #061012;
      pointer-events: none;
      z-index: 45;
    }}
  </style>

  <div id="root" data-composition-id="s4" data-width="1920" data-height="1080">
    <div class="top-band">
      <div class="band-left">
        <div class="live-dot" id="s4-dot"></div>
        <div class="band-kicker" style="white-space:nowrap;" data-layout-ignore>CLOUD9 SELF-SCOUT</div>
      </div>
      <div class="callout-slot" data-layout-allow-overlap>
        <div class="callout-strip" id="c9-haven">
          <span class="cs-tag" data-layout-ignore>CLOUD9 GC · HAVEN</span>
          <span class="cs-val">91.4%</span>
          <span class="cs-sub">Site C traps (+31.8 pp vs median)</span>
        </div>
        <div class="callout-strip crimson" id="c9-summit">
          <span class="cs-tag" data-layout-ignore>REFUSED · SUMMIT</span>
          <span class="cs-val">3g &lt; 10</span>
          <span class="cs-sub">Percentages locked · Zero bluffing</span>
        </div>
      </div>
    </div>

    <div class="stage-frame" id="s4-frame" data-layout-allow-overflow>
      <video
        id="vid-selfscout"
        class="clip live-video"
        src="assets/clip_v2_selfscout.mp4"
        data-start="0"
        data-duration="{dur:.3f}"
        muted
      ></video>
      <div id="crimson-flash" data-layout-allow-overlap></div>
    </div>

    <div id="dip-veil" data-layout-allow-overlap></div>
  </div>

  <script>
    const tl = gsap.timeline({{ paused: true }});

    gsap.set('#s4-frame', {{ x: 92, filter: 'blur(12px)', opacity: 0.7 }});
    gsap.set('#c9-haven', {{ autoAlpha: 0, y: -10, filter: 'blur(6px)' }});
    gsap.set('#c9-summit', {{ autoAlpha: 0, scale: 0.94, filter: 'blur(8px)' }});
    gsap.set('#crimson-flash', {{ opacity: 0 }});
    gsap.set('#dip-veil', {{ opacity: 0 }});

    // Horizontal Whip Smear landing crisp
    tl.to('#s4-frame', {{ x: 0, filter: 'blur(0px)', opacity: 1, duration: 0.30, ease: 'expo.out' }}, 0.0);
    tl.to('#c9-haven', {{ autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.34, ease: 'expo.out' }}, 0.55);

    // Exact click frame on Summit (3g < 10) -> Hard Refusal Colour Flip + crimson border pulse!
    tl.to('#c9-haven', {{ autoAlpha: 0, filter: 'blur(8px)', duration: 0.16, ease: 'power3.in' }}, {t_sum:.3f});
    tl.to('#s4-dot', {{ backgroundColor: '#E03A42', duration: 0.18 }}, {t_sum + 0.12:.3f});
    tl.to('#crimson-flash', {{ opacity: 0.92, duration: 0.14, ease: 'power2.out' }}, {t_sum + 0.14:.3f});
    tl.to('#crimson-flash', {{ opacity: 0.32, duration: 0.55, ease: 'power2.out' }}, {t_sum + 0.28:.3f});
    tl.to('#c9-summit', {{ autoAlpha: 1, scale: 1, filter: 'blur(0px)', duration: 0.32, ease: 'expo.out' }}, {t_sum + 0.16:.3f});

    // Clean 3-frame dip cut into Scene 5
    tl.to('#dip-veil', {{ opacity: 0.65, duration: 0.14, ease: 'power2.in' }}, {dur - 0.14:.3f});

    window.__timelines = window.__timelines || {{}};
    window.__timelines["s4"] = tl;
    tl.seek(0);
  </script>
</template>
"""
    (COMPS / "s4_selfscout.html").write_text(content, encoding="utf-8")


def write_s5_proof(tl: dict, markers: dict) -> None:
    """Scene 5: Zero-Overlap 3-Band Audit Evidence Lab -> Architectural Slide-Up JetBrains Bento."""
    s = tl["scenes"]["s5"]
    b = beat_map(tl)
    dur = float(s["duration"])
    t_jb = round(b["s5_02"]["start"] - s["start"] - 0.25, 3)
    m = markers.get("clip_v2_audit", {}).get("markers", {})
    t_wf = round(m.get("click_walkforward", 3.4), 3)
    t_kill = round(m.get("click_killed", 6.7), 3)

    content = f"""<template>
  <style>
{FONT_FACE_CSS}
    #root {{
      position: absolute;
      inset: 0;
      width: 1920px;
      height: 1080px;
      overflow: hidden;
      background: #061012;
      color: #F3F0E8;
      font-family: 'Archivo', sans-serif;
    }}
    .top-band {{
      position: absolute;
      left: 176px;
      right: 176px;
      top: 24px;
      height: 68px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      z-index: 20;
    }}
    .band-kicker {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 21px;
      font-weight: 700;
      letter-spacing: 0.14em;
      color: #4FD1A5;
      text-transform: uppercase;
    }}
    .audit-pills {{
      display: flex;
      gap: 14px;
    }}
    .a-pill {{
      background: #0B1B1E;
      border: 1.5px solid rgba(79, 209, 165, 0.42);
      border-radius: 10px;
      padding: 10px 20px;
      display: flex;
      align-items: baseline;
      gap: 10px;
      white-space: nowrap;
    }}
    .a-pill.red {{ border-color: rgba(224, 58, 66, 0.58); background: #190B0E; }}
    .a-num {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 28px;
      font-weight: 700;
      color: #F3F0E8;
    }}
    .a-lbl {{
      font-family: 'Archivo', sans-serif;
      font-size: 28px;
      font-weight: 600;
      color: #B6CBCB;
    }}
    .stage-frame {{
      position: absolute;
      left: 176px;
      top: 104px;
      width: 1568px;
      height: 882px;
      border-radius: 14px;
      overflow: hidden;
      border: 1.5px solid rgba(79, 209, 165, 0.28);
      background: #071417;
      z-index: 10;
    }}
    .live-video {{
      width: 1568px;
      height: 882px;
      object-fit: cover;
      display: block;
    }}

    /* Part 5B: Spacious JetBrains Engineering Bento Stage */
    #jb-stage {{
      position: absolute;
      inset: 0;
      background: #061012;
      z-index: 30;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 84px 128px;
    }}
    .jb-grid-bg {{
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(rgba(79,209,165,0.04) 1px, transparent 1px),
        linear-gradient(90deg, rgba(79,209,165,0.04) 1px, transparent 1px);
      background-size: 64px 64px;
    }}
    .jb-inner {{
      position: relative;
      z-index: 32;
      width: 100%;
      max-width: 1620px;
      display: flex;
      flex-direction: column;
      align-items: center;
    }}
    .jb-eyebrow {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 28px;
      font-weight: 700;
      letter-spacing: 0.2em;
      color: #4FD1A5;
      text-transform: uppercase;
      margin-bottom: 20px;
    }}
    .jb-headline {{
      font-family: 'Outfit', sans-serif;
      font-size: 64px;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: #F3F0E8;
      text-align: center;
      margin-bottom: 54px;
    }}
    .bento-2 {{
      display: flex;
      gap: 36px;
      width: 100%;
      margin-bottom: 36px;
    }}
    .b-card {{
      flex: 1;
      background: #0B1B1E;
      border: 1.5px solid rgba(79, 209, 165, 0.34);
      border-radius: 16px;
      padding: 44px 48px;
    }}
    .b-tool {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 28px;
      font-weight: 700;
      letter-spacing: 0.16em;
      color: #4FD1A5;
      text-transform: uppercase;
      margin-bottom: 22px;
    }}
    .b-hero-num {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 86px;
      font-weight: 700;
      line-height: 1.0;
      color: #F3F0E8;
      margin-bottom: 22px;
      display: flex;
      align-items: baseline;
      gap: 22px;
    }}
    .num-old {{ color: #E03A42; text-decoration: line-through; opacity: 0.85; }}
    .num-arrow {{ color: #6B8B8F; font-size: 56px; }}
    .num-new {{ color: #4FD1A5; }}
    .b-desc {{
      font-family: 'Archivo', sans-serif;
      font-size: 28px;
      font-weight: 500;
      color: #D2E0E1;
      line-height: 1.38;
    }}
    .ledger-bar {{
      width: 100%;
      background: rgba(11, 27, 30, 0.92);
      border: 1.5px solid rgba(243, 240, 232, 0.16);
      border-radius: 12px;
      padding: 24px 36px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-family: 'JetBrains Mono', monospace;
      font-size: 28px;
      font-weight: 700;
      color: #D8E6E7;
    }}
    .ledger-bar span {{ color: #4FD1A5; }}
  </style>

  <div id="root" data-composition-id="s5" data-width="1920" data-height="1080">
    <div class="top-band">
      <div class="band-kicker" style="white-space:nowrap;" data-layout-ignore>AUDIT EVIDENCE LAB</div>
      <div class="audit-pills">
        <div class="a-pill" id="ac-1">
          <span class="a-num">179,284</span>
          <span class="a-lbl">5Hz Hits</span>
        </div>
        <div class="a-pill" id="ac-2">
          <span class="a-num">717</span>
          <span class="a-lbl">Folds</span>
        </div>
        <div class="a-pill red" id="ac-3">
          <span class="a-num">5</span>
          <span class="a-lbl">Killed</span>
        </div>
      </div>
    </div>

    <div class="stage-frame" id="s5-frame" data-layout-allow-overflow>
      <video
        id="vid-audit"
        class="clip live-video"
        src="assets/clip_v2_audit.mp4"
        data-start="0"
        data-duration="{t_jb + 0.5:.3f}"
        muted
      ></video>
    </div>

    <div id="jb-stage" data-layout-allow-overlap>
      <div class="jb-grid-bg" data-layout-allow-overlap></div>
      <div class="jb-inner">
        <div class="jb-eyebrow" id="jb-eye">ENGINEERING VERIFICATION · CLOUD9 × JETBRAINS 2026</div>
        <div class="jb-headline" id="jb-head">Engineered and verified with JetBrains.</div>

        <div class="bento-2">
          <div class="b-card" id="jb-c1">
            <div class="b-tool">WEBSTORM 2026.3.2</div>
            <div class="b-hero-num">
              <span class="num-old">10</span>
              <span class="num-arrow">→</span>
              <span class="num-new">0</span>
            </div>
            <div class="b-desc">Headless inspections resolved to zero defects across all 22 web/src files + 5 Run Configs.</div>
          </div>

          <div class="b-card" id="jb-c2">
            <div class="b-tool">INTELLIJ HTTP CLIENT</div>
            <div class="b-hero-num">
              <span class="num-new">12 / 12</span>
            </div>
            <div class="b-desc">Live production edge assertions passing via ijhttp 2026.3 (CSP, refusal gates &amp; anti-leak).</div>
          </div>
        </div>

        <div class="ledger-bar" id="jb-bar">
          <div id="jb-l1"><span>14/14</span> E2E + PYTEST</div>
          <div id="jb-l2"><span>291.6 KB</span> GZIPPED JSON</div>
          <div id="jb-l3"><span>0 LEAKS</span> GRID · MIT</div>
        </div>
      </div>
    </div>
  </div>

  <script>
    const tl = gsap.timeline({{ paused: true }});

    gsap.set('#s5-frame', {{ scale: 1.03, opacity: 0.3 }});
    gsap.set(['#ac-1', '#ac-2', '#ac-3'], {{ autoAlpha: 0, y: -12, filter: 'blur(6px)' }});
    gsap.set('#jb-stage', {{ autoAlpha: 0, y: 72 }});
    gsap.set(['#jb-eye', '#jb-head'], {{ opacity: 0, filter: 'blur(6px)' }});
    gsap.set(['#jb-c1', '#jb-c2'], {{ opacity: 0, y: 26 }});
    gsap.set('#jb-bar', {{ opacity: 0, y: 18 }});
    gsap.set(['#jb-l1', '#jb-l2', '#jb-l3'], {{ opacity: 0, y: 10 }});

    tl.to('#s5-frame', {{ scale: 1, opacity: 1, duration: 0.36, ease: 'expo.out' }}, 0.0);
    tl.to('#ac-1', {{ autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.34, ease: 'expo.out' }}, 0.65);
    tl.to('#ac-2', {{ autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.34, ease: 'expo.out' }}, {t_wf + 0.12:.3f});
    tl.to('#ac-3', {{ autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.34, ease: 'expo.out' }}, {t_kill + 0.12:.3f});

    // Architectural slide-up into JetBrains Proof Bento
    tl.to('#jb-stage', {{ autoAlpha: 1, y: 0, duration: 0.44, ease: 'expo.out' }}, {t_jb:.3f});
    tl.to('#jb-eye', {{ opacity: 1, filter: 'blur(0px)', duration: 0.24, ease: 'power2.out' }}, {t_jb + 0.24:.3f});
    tl.to('#jb-head', {{ opacity: 1, filter: 'blur(0px)', duration: 0.32, ease: 'power3.out' }}, {t_jb + 0.32:.3f});
    tl.to('#jb-c1', {{ opacity: 1, y: 0, duration: 0.46, ease: 'expo.out' }}, {t_jb + 0.56:.3f});
    tl.to('#jb-c2', {{ opacity: 1, y: 0, duration: 0.46, ease: 'expo.out' }}, {t_jb + 3.4:.3f});
    tl.to('#jb-bar', {{ opacity: 1, y: 0, duration: 0.36, ease: 'expo.out' }}, {t_jb + 5.6:.3f});
    tl.to('#jb-l1', {{ opacity: 1, y: 0, duration: 0.36, ease: 'expo.out' }}, {t_jb + 6.0:.3f});
    tl.to('#jb-l2', {{ opacity: 1, y: 0, duration: 0.36, ease: 'expo.out' }}, {t_jb + 8.4:.3f});
    tl.to('#jb-l3', {{ opacity: 1, y: 0, duration: 0.36, ease: 'expo.out' }}, {t_jb + 10.6:.3f});
    tl.to('#jb-stage', {{ opacity: 0.25, duration: 0.26, ease: 'power3.in' }}, {dur - 0.26:.3f});

    window.__timelines = window.__timelines || {{}};
    window.__timelines["s5"] = tl;
    tl.seek(0);
  </script>
</template>
"""
    (COMPS / "s5_proof.html").write_text(content, encoding="utf-8")


def write_s6_endcard(tl: dict) -> None:
    """Scene 6: Performed Brand Mark End Card -> Dead-Still Hold (>= 4.2s)."""
    s = tl["scenes"]["s6"]
    b = beat_map(tl)
    t_b1 = round(b["s6_01"]["start"] - s["start"], 3)

    content = f"""<template>
  <style>
{FONT_FACE_CSS}
    #root {{
      position: absolute;
      inset: 0;
      width: 1920px;
      height: 1080px;
      overflow: hidden;
      background: #061012;
      color: #F3F0E8;
      font-family: 'Archivo', sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }}
    .end-glow {{
      position: absolute;
      inset: 0;
      background: radial-gradient(circle at 50% 46%, rgba(79,209,165,0.16) 0%, rgba(6,16,18,0.98) 58%);
      pointer-events: none;
    }}
    .end-stack {{
      position: relative;
      z-index: 10;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
    }}
    .end-lockup {{
      display: flex;
      align-items: center;
      gap: 32px;
      margin-bottom: 34px;
    }}
    .end-crest {{
      width: 112px;
      height: 112px;
      flex-shrink: 0;
    }}
    .end-wordmark {{
      font-family: 'Outfit', sans-serif;
      font-size: 104px;
      font-weight: 800;
      letter-spacing: 0.05em;
      line-height: 1;
      color: #F3F0E8;
    }}
    .end-tagline {{
      font-family: 'Archivo', sans-serif;
      font-size: 40px;
      font-weight: 600;
      color: #D2E1E2;
      letter-spacing: -0.01em;
      margin-bottom: 52px;
    }}
    .end-cta {{
      background: #4FD1A5;
      color: #061012;
      font-family: 'Outfit', sans-serif;
      font-size: 36px;
      font-weight: 700;
      letter-spacing: 0.01em;
      padding: 22px 54px;
      border-radius: 999px;
      box-shadow: 0 20px 56px rgba(79, 209, 165, 0.28);
      margin-bottom: 44px;
    }}
    .end-meta {{
      font-family: 'JetBrains Mono', monospace;
      font-size: 28px;
      font-weight: 600;
      color: #9CB4B7;
      letter-spacing: 0.04em;
    }}
  </style>

  <div id="root" data-composition-id="s6" data-width="1920" data-height="1080">
    <div class="end-glow" data-layout-allow-overlap></div>
    <div class="end-stack">
      <div class="end-lockup">
        <div class="end-crest" id="ec-crest">{CREST_SVG_PARTS}</div>
        <div class="end-wordmark" id="ec-word">BARRIERDROP</div>
      </div>
      <div class="end-tagline" id="ec-tag">Three rules. Zero bluffing.</div>
      <div class="end-cta" id="ec-cta">barrierdrop.faizzz.web.id</div>
      <div class="end-meta" id="ec-meta">github.com/Faiz-abdurrachman/barrierdrop  ·  MIT  ·  Cloud9 × JetBrains</div>
    </div>
  </div>

  <script>
    const tl = gsap.timeline({{ paused: true }});

    gsap.set('#ec-crest', {{ scale: 0.78, opacity: 0 }});
    gsap.set('#ec-crest .crest-slash', {{ y: -14, opacity: 0 }});
    gsap.set('#ec-word', {{ clipPath: 'inset(0 100% 0 0)', opacity: 1 }});
    gsap.set('#ec-tag', {{ opacity: 0, filter: 'blur(8px)' }});
    gsap.set('#ec-cta', {{ opacity: 0, y: 20, scale: 0.96 }});
    gsap.set('#ec-meta', {{ opacity: 0 }});

    tl.to('#ec-crest', {{ scale: 1, opacity: 1, duration: 0.44, ease: 'expo.out' }}, 0.12);
    tl.to('#ec-crest .crest-slash', {{ y: 0, opacity: 1, duration: 0.28, ease: 'expo.out' }}, 0.34);
    tl.to('#ec-word', {{ clipPath: 'inset(0 0% 0 0)', duration: 0.48, ease: 'expo.out' }}, 0.44);
    tl.to('#ec-tag', {{ opacity: 1, filter: 'blur(0px)', duration: 0.36, ease: 'power3.out' }}, {t_b1 + 0.95:.3f});
    tl.to('#ec-cta', {{ opacity: 1, y: 0, scale: 1, duration: 0.44, ease: 'expo.out' }}, {t_b1 + 2.05:.3f});
    tl.to('#ec-meta', {{ opacity: 1, duration: 0.36, ease: 'power2.out' }}, {t_b1 + 2.45:.3f});

    window.__timelines = window.__timelines || {{}};
    window.__timelines["s6"] = tl;
    tl.seek(0);
  </script>
</template>
"""
    (COMPS / "s6_endcard.html").write_text(content, encoding="utf-8")


def write_captions(tl: dict) -> None:
    """Clean studio-floor captions (bottom: 22px) sitting strictly in the 94px floor below the 1568x882 live app."""
    live_beats = [b for b in tl["beats"] if b.get("show_caption")]
    items_html = []
    tweens = []

    for b in live_beats:
        cid = f"cap_{b['id']}"
        txt = html.escape(b["caption"])
        st = float(b["start"])
        en = float(b["end"])
        items_html.append(f'      <div class="cap-pill" id="{cid}">{txt}</div>')
        tweens.append(f"    gsap.set('#{cid}', {{ autoAlpha: 0, y: 8 }});")
        tweens.append(f"    tl.to('#{cid}', {{ autoAlpha: 1, y: 0, duration: 0.20, ease: 'expo.out' }}, {st:.3f});")
        tweens.append(f"    tl.to('#{cid}', {{ autoAlpha: 0, y: -4, duration: 0.14, ease: 'power2.in' }}, {max(st + 0.25, en - 0.08):.3f});")

    content = f"""<template>
  <style>
{FONT_FACE_CSS}
    #root {{
      position: absolute;
      inset: 0;
      width: 1920px;
      height: 1080px;
      pointer-events: none;
    }}
    .cap-wrap {{
      position: absolute;
      left: 0;
      right: 0;
      bottom: 22px;
      display: flex;
      justify-content: center;
      pointer-events: none;
    }}
    .cap-pill {{
      position: absolute;
      bottom: 0;
      background: rgba(11, 27, 30, 0.94);
      border: 1.5px solid rgba(79, 209, 165, 0.34);
      border-radius: 999px;
      padding: 11px 30px;
      font-family: 'Archivo', sans-serif;
      font-size: 28px;
      font-weight: 600;
      color: #F3F0E8;
      letter-spacing: 0.01em;
      white-space: nowrap;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45);
    }}
  </style>

  <div id="root" data-composition-id="captions" data-width="1920" data-height="1080">
    <div class="cap-wrap" data-layout-allow-overlap>
{chr(10).join(items_html)}
    </div>
  </div>

  <script>
    const tl = gsap.timeline({{ paused: true }});
{chr(10).join(tweens)}

    window.__timelines = window.__timelines || {{}};
    window.__timelines["captions"] = tl;
    tl.seek(0);
  </script>
</template>
"""
    (COMPS / "captions.html").write_text(content, encoding="utf-8")


def main() -> None:
    COMPS.mkdir(parents=True, exist_ok=True)
    tl = json.loads((ROOT / "audio_timeline_v2.json").read_text(encoding="utf-8"))
    markers = json.loads((ROOT / "clip_markers_v2.json").read_text(encoding="utf-8"))

    # Remove old v1 composition files so the project stays 100% clean
    for old in ("ch1_problem.html", "ch2_flow.html", "ch3_wartable.html", "ch4_proof.html", "ch5_jetbrains_close.html"):
        p = COMPS / old
        if p.exists():
            p.unlink()

    write_index(tl)
    write_s1_hook(tl)
    write_s2_promise(tl)
    write_s3_wartable(tl, markers)
    write_s4_selfscout(tl, markers)
    write_s5_proof(tl, markers)
    write_s6_endcard(tl)
    write_captions(tl)
    print(f"Built Barrierdrop v2 Commercial Launch Film project ({tl['total_duration']:.2f}s, 6 scenes + captions)")


if __name__ == "__main__":
    main()
