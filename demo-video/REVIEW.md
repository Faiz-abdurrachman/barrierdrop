# HyperFrames Visual & Craft Review — Barrierdrop Demo (2026)

- **Composition Duration:** `160.610s` (`2:40.63` rendered MP4, `47.3 MB`, safely below Devpost `3:00` limit)
- **Resolution / FPS:** `1920x1080` @ `30fps` (`yuv420p`, broadcast H.264, `4,819` frames)
- **Automated `hyperframes check --json`:** `ok: true` — **0 errors, 0 warnings** across `lint`, `runtime`, `layout`, `contrast` (`22/22` passed), `craft`, and `audio`.
- **Integrated Audio Mix (`ffmpeg ebur128`):** `-15.2 LUFS` integrated, `-1.4 dBFS` true peak (`0` clipping).
- **4-Role War-Room Audit:** All 4 auditors (`venture-ceo`, `venture-cto`, `venture-pitch`, `venture-judge`) cleared (**4/4 `PASS / SHIP`**, logged in `demo-video/WAR_ROOM_AUDIT.md`).

## Keyframe & Seam Audit Notes
- **Frame 0 (`docs/devpost/cover-16x9.png`):** Clean broadcast key art cover with `BarrierdropCrest`, `BARRIERDROP`, verified corpus counters (`1,983 PRO GAMES`, `40,601 ROUNDS`, `13 MAPS 60CM CAD`), strategist silhouette, and zero captions at `t=0`.
- **Elevated Studio Browser Stage (`ch1`, `ch3`, `ch4`):** Exact `1600x900` 16:9 viewport + `60px` browser bar (`y = 16..976px`). Dedicated bottom caption pill occupies `y = 994..1064px` -> **0% caption-on-UI overlap**. Softened studio punch-ins (`scale <= 1.08`) keep `"3-RULE COACH BRIEF"`, left-edge headers, and Summit's `"OBSERVED CORRIDORS ONLY · 3 CORPUS GAMES"` stamp completely unclipped.
- **Seam Verification (`review-seam-01..04.jpg`):**
  - Seam 1 (`23.191s`, `ch1 -> ch2`): Zero blank flash; `ch2` header starts settled.
  - Seam 2 (`37.861s`, `ch2 -> ch3`): Instant cut to live `/brief` War-Table.
  - Seam 3 (`89.738s`, `ch3 -> ch4`): Caught final `0.25s` Buy-Phase preloader curtain tail at `t=0` of `clip_03_selfscout.mp4`; patched with `data-media-start="0.50"` on `#ch4-vid-self` (`0.82x`) and `data-media-start="0.45"` on `#ch4-vid-audit` (`0.78x`) so both cuts land cleanly on settled production pages.
  - Seam 4 (`134.559s`, `ch4 -> ch5`): Instant cut from Killed Hypotheses ledger to 2×2 JetBrains verification proof grid.
- **Phone Legibility (`review-phone.jpg` @ `360px`):** All readable text `>= 28px`, high contrast against `#061012` / `#0B1220`, zero edge bleed on clamped punch-ins.
- **End Card Hold (`endcard-final.png`):** `4.2s+` clean hold showing `BarrierdropCrest`, `BARRIERDROP`, `barrierdrop.faizzz.web.id`, and `github.com/Faiz-abdurrachman/barrierdrop` (MIT).
