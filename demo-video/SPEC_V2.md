# Barrierdrop v2 Commercial Launch Film — Production Spec

- **Format:** `1920 × 1080`, `30 fps` CFR H.264 (`yuv420p`), `48 kHz` stereo AAC (`192 kbps`).
- **Duration:** `122.91s` (`2:02.91`, strictly `< 3:00` Devpost cap).
- **Narration:** Local Kokoro-82M ONNX (`am_michael`, `1.03x`), `230` plain-English words (`~112 WPM`, zero AI buzzwords, zero em-dashes).
- **Audio Target:** `-15.5` to `-14.5 LUFS` integrated, `<= -1.2 dBTP` true peak, `0` clipping. Two-stage dynamic score from `barrierdrop-theme.mp3` (95 BPM) with FFmpeg `sidechaincompress` ducking under speech + onset-compensated studio foley SFX landing `+1 frame` (`+0.033s`) after visual contact.

## Worlds & Transitions With a Cause

| Scene | Time | World | Transition In | Core Visual Job |
| --- | --- | --- | --- | --- |
| `s1` | `0:00–0:18` | Obsidian 60cm Buy-Phase Radar -> Brand Stage | Frame 0 sharp optical center -> Barrier Split Aperture (`riser` -> `impact-bass-1`) | Open the line (`1 camera.` -> `9 unseen traps.`) + 9 nodes ignite -> Crest + `BARRIERDROP` + `1,983 / 40,601 / 13` |
| `s2` | `0:18–0:25` | Editorial Tactical Parchment (`#F3F0E8`) | Bottom-up Colour Flood (`power2.inOut`, `whoosh-short`) | Ink-contrast headline (`Pick any rival. Get 3 honest rules.`) + 3 airy steps -> Matchup Pill Morphs into World |
| `s3` | `0:25–1:06` | Live Production War-Table (`/brief`, Retina 1920×1080) | Object Becomes The World (`scale` + `border-radius -> 0`, `whoosh`) | Eased commercial pointer + 2× Isolated Hero Callouts (`98.6%`, `3D RAYS`, `71.1%`, `2 CLICKS`) + 1-Page Print Card Carry-Across |
| `s4` | `1:06–1:25` | Live Cloud9 Self-Scout (`/self-scout`, Retina 1920×1080) | Horizontal Whip Smear (`blur 12px -> 0`, `whoosh-short`) | `91.4%` Site C callout -> Exact-frame Summit click (`3g < 10`) Crimson Colour Flip + soft `error` lock cue |
| `s5` | `1:25–1:53` | Live Audit Lab (`/audit`) -> JetBrains Engineering Bento | 3-frame Dip Cut -> Architectural Slide-Up Flood (`whoosh` / `whoosh-short`) | `179,284` hits, `717` folds, `5` killed -> Spacious 2-pillar Bento (`WebStorm 10 -> 0`, `ijhttp 12/12`, `14/14`, `291.6 KB`, `0 leaks`) |
| `s6` | `1:53–2:03` | Centered Obsidian Brand Spotlight | Breath fade -> Performed Crest Lockup (`impact-bass-2`) | Crest draws -> Emerald slash drops -> Wordmark wipes -> CTA `barrierdrop.faizzz.web.id` -> `4.5s` dead-still hold |

## Banned Defaults Enforced
- Zero fade+slide-up repetition across consecutive scenes.
- Zero tiny browser window floating inside an empty canvas (`1856×1044` retina full-bleed stage).
- Zero breathing/pulsing/floating idle loops on landed titles or UI.
- Zero captions on Frame 0, kinetic title cards, or End Card (captions only guide live footage beats; full timed `.srt` exported separately for YouTube CC).
- Zero fabricated metrics or raw GRID redistribution.
