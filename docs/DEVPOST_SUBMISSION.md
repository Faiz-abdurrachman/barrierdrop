# Devpost Submission Package: Barrierdrop (Cloud9 x JetBrains Sky's The Limit Hackathon 2026)

> Copy-paste ready package verified against `docs/verified-metrics.json`, `docs/jetbrains-workflow/webstorm-inspection-report.json`, and live production at `https://barrierdrop.faizzz.web.id`.

---

## Form Metadata

- **Project Name:** Barrierdrop: 3-Rule VALORANT Match Briefs
- **Tagline (<= 60 chars):** Off-camera traps, 3D rays & Op triggers from 1,983 pro games
- **Primary Category:** Category 1: VALORANT / Game Changers (Tactical Scouting, Utility Placement & Operator Profiler)
- **Bonus Track:** Best AI-Powered Workflow Story
- **Live Demo URL:** `https://barrierdrop.faizzz.web.id`
- **Live YouTube Demo URL (Public, 2:03 Commercial Cut):** `https://youtu.be/kjRisRrivR8`
- **Live Devpost Submission URL:** `https://devpost.com/software/barrierdrop-3-rule-valorant-match-briefs`
- **Public Repository URL (MIT License):** `https://github.com/Faiz-abdurrachman/barrierdrop`
- **AI Workflow Story URL (Bonus Track):** `https://github.com/Faiz-abdurrachman/barrierdrop/blob/main/AI_SHOWCASE.md`
- **Methodology & Proofs URL:** `https://github.com/Faiz-abdurrachman/barrierdrop/blob/main/METHODOLOGY.md`
- **JetBrains Air Devpost Checkbox (Gate A):** Select **`No`** (verified locally in `docs/jetbrains-workflow/air-session-log.md`; active verified JetBrains tools are **WebStorm `2026.3.2`**, **IntelliJ HTTP Client `ijhttp 2026.3`**, and **`.junie/guidelines.md`**)
- **Built With:** `webstorm`, `jetbrains`, `jetbrains-http-client`, `python`, `uv`, `numpy`, `scipy`, `orjson`, `react`, `typescript`, `tailwindcss`, `zod`, `vite`, `gsap`, `playwright`, `cloudflare-pages`, `grid-esports`

---

## Project Story (Devpost Markdown Body)

### Inspiration

Watch any broadcast VALORANT match during buy phase and notice what the observer camera shows: one duelist jumping around spawn or a replay graphic. Meanwhile, nine other players drop Alarmbots, Trapwires, Turrets, and opening setups completely off-camera before the barrier falls.

Coaches prepping between tournament matches do not get four hours to scrub raw VODs or study forty dashboard charts. They get ten minutes before stage walkout. We built Barrierdrop to turn 857 official GRID Esports VALORANT series into a single printable page with three verifiable rules and explicit refusal gates whenever sample size or physics cannot support a call.

### What it does

Barrierdrop distills **817 valid series (1,983 finished games, 40,601 rounds, 186,107 matched 5Hz damage hits)** across **38 VCT and Game Changers teams** and **13 original 60cm VALORANT CAD maps** into four focused views:

1. **Storytelling Overview (`/`):** Opens with a GSAP Buy-Phase Breach preloader overlaying Haven's live 60cm CAD wireframe and buy-phase barrier walls, followed by interactive problem breakdowns, six tactical module guides, painted arena previews that flip directly into live 60cm CAD blueprints, and a full 13-map interactive roster.
2. **3-Rule Match Brief War-Table (`/brief`):**
   - **Rule 01 (Buy-Phase Sentinel Anchor):** Maps freezetime traps (`in_grid: true`) onto `valorant-api` Site A/B/C hulls and flags open lanes under 5%. On Haven (5Hz, 12 games), FlyQuest Red stacks Site B (58.6%) and leaves **Site A un-anchored 98.6% of defense rounds (2 of 140)**. We separate flat intent-to-treat first-contact (-0.4 pp, p = 0.529, n = 20,671) from conditional post-plant lift (+3.5 pp overall, p = 1.6e-05; +4.1 pp on 3-site maps).
   - **Rule 02 (0-20s Calibrated 3D Aim Corridors + Class D Refusal):** Enforces a compile-time 4-Class Physics Honesty Contract verified against 179,284 5Hz Class-A hits (6.65 deg weighted angle, +/-5.52m 5-fold series-grouped CV MAE). Map-overlay smokes (Omen Dark Cover, Astra Stars, Clove Ruse, Brimstone Sky Smoke, Tejo Guided Salvo) plot hollow caster-origin rings and refuse fake landing dots.
   - **Rule 03 (Operator Economy Trigger & 0-20s Window):** Maps team sniper carriers and four Defender credit bands (under 22k: 12.0% up to 35k+: 58.1% league-wide; 71.1% for FlyQuest Red on Haven), paired with the 0-20s Operator swing (69.7% early kill, 51.8% denied, 33.4% punished in 0-25s across 8,552 full-buy Op rounds).
   - **Coach Workflow Tools:** Interactive VALORANT Round Clock filtering, tap-to-inspect 60cm pin telemetry, a 5-step interactive Coach Guide modal with visual map legend, a slide-over VOD drawer with copyable references, and 1-click export to Discord Markdown, local `.md` file download, or an ink-saver 1-page landscape A4/US-Letter Coach Card.
3. **Cloud9 Self-Scout & Hard Refusal Gate (`/self-scout`):** Benchmarks Cloud9 Game Changers (5Hz) and Cloud9 VCT (1Hz) against league medians. On Haven, C9 GC stacks 91.4% (32/35) of buy-phase traps on Site C (+31.8 pp above median). Selecting **Summit (3 corpus games, below our 10-game floor)** locks every percentage and stamps `REFUSED / OBSERVED CORRIDORS ONLY` instead of bluffing thin film.
4. **Audit Evidence Lab (`/audit`):** Publishes all four verification suites directly inside the app: Physics Contract, 8-Guard Telemetry Hygiene, 717-Fold Expanding Chronological Walk-Forward + 2026-02-28 holdout, and 5 Killed Hypotheses disproved before shipping.

### How we built it

- **Streaming Python ETL (`etl/`):** Built with Python 3.14, `uv`, NumPy, SciPy, and `orjson` (with custom closed-form 3x3 Ridge and warm-started 7x7 Newton-IRLS L2 Logistic solvers in pure NumPy/SciPy) to stream all 857 raw GRID starter series locally while capping peak parent RSS at 443.6 MB (757s end-to-end build, 9.84s for all 717 chronological walk-forward folds). Zero Riot Games minimap PNGs are used; all 13 maps are reconstructed as Manhattan-orthogonal 60cm CAD SVGs grounded to `valorant-api` transforms. Only compact derived aggregates (54 JSON files, 291.6 KB gzipped including manifest) ship to the browser so zero raw GRID feeds ever enter git or Cloudflare.
- **Frontend War-Table (`web/`):** Built with React 19, TypeScript, Tailwind CSS v4, Zod runtime schemas, GSAP ScrollTrigger, self-hosted WOFF2 typography, and strict browser security headers (`default-src 'none'`, `script-src 'self'`, `style-src-attr 'none'`, `media-src 'self'`, `frame-ancestors 'none'`, `require-trusted-types-for 'script'`). Deployed globally on Cloudflare Pages.
- **JetBrains Toolchain & AI Workflow Story (`.idea/` & `.junie/`):**
  - **WebStorm 2026.3.2 (`WS-263.9005.87`):** Configured 5 shared Run Configurations (`.idea/runConfigurations/*.xml`) and ran headless code inspections (`.idea/inspectionProfiles/Project_Default.xml`) after `tsc` passed. WebStorm caught 10 real CSS and TypeScript defects missed by `tsc` (`CssNonIntegerLengthInPixels`, 8 `CssUnusedSymbol` findings including dynamic Tailwind class resolution, and `JSUnusedGlobalSymbols`). Resolving them drove continuous verification to **0 findings across all 22 `web/src` files** (`docs/jetbrains-workflow/webstorm-inspection-report.json`).
  - **JetBrains IntelliJ HTTP Client (`ijhttp 2026.3`):** Built `.idea/httpRequests/barrierdrop-contract.http` to verify 7 live production requests / 12 edge assertions (strict CSP + Trusted Types, 857-series manifest, under-512 KB gzip budget, Summit hard refusal, 717 folds, safe SVG geometry, and 404 anti-redistribution probe for `/meta/games.csv`).
  - **Adversarial AI Engineering Story ([AI_SHOWCASE.md](https://github.com/Faiz-abdurrachman/barrierdrop/blob/main/AI_SHOWCASE.md) & `.junie/guidelines.md`):** Documented our complete multi-agent falsification workflow where automated empirical checks killed 5 early hypotheses before shipping, WebStorm inspections caught 10 defects missed by `tsc`, and `ijhttp` + live Playwright E2E closed every production CSP and copy gap. Verified local `air 3.3.0` CLI behavior transparently (`docs/jetbrains-workflow/air-session-log.md`).

### Challenges we ran into

1. **Five early hypotheses failed empirical checks (so we killed them):**
   - `in_grid: false` rows turned out to be 99.94% inter-round signature resets (109,332 of 109,403), not hidden buy-phase setups (`KILL-01`).
   - VCT Americas 2025 runs at 1Hz (1200ms gaps) where interpolating player frames drags traces through solid walls; we replaced interpolation with strict nearest-frame snapping and a visible `5Hz` vs `1Hz` cadence pill (`KILL-02`).
   - Early contact tempo showed flat win rates on Haven (52.0% vs 52.8% vs 52.0%, p = 0.63); we deleted the planned tempo card (`KILL-03`).
   - Only Astra Stars is cast stationary (0.0 cm/s median); Omen, Brimstone, Clove, and Tejo place map-overlay abilities while moving at 117 to 241 cm/s, decoupling target locations from the 3D view ray (`KILL-04`).
   - A collider audit caught that Card 01's +3.5/+4.1 pp lift holds conditionally post-plant while all-full-buy first-contact is flat, and Card 03's pre-kill anti-Op lift carries an immortal-time exposure caveat (`KILL-05`).
2. **O(N^2) walk-forward bottleneck:** Computing residual percentiles inside the 186,107-hit loop across 717 expanding folds stalled for 23+ minutes. Hoisting Ridge fits and quantiles once per series dropped runtime to **9.84 seconds**.
3. **Production-only CSP collisions:** Running Playwright against live Cloudflare Pages caught Vite inlining small font subsets as `data:` URIs and Cloudflare Web Analytics injecting `beacon.min.js`. Disabling Vite asset inlining (`assetsInlineLimit: 0`) and adding a host-scoped Cloudflare RUM disable rule restored zero console errors without loosening CSP.

### Accomplishments that we're proud of

- **Zero hallucinated calls:** Every thin map sample (under 10 corpus games, like Summit at 3g) hard-locks percentages, and every map-overlay smoke refuses landing guesses.
- **Automated calibration kill-switch:** On Task B (32,448 out-of-sample rounds), `L2 Logistic` scored highest ROC-AUC (0.7693) but tripped our `ECE <= 0.03` gate (0.0358) above 35k bank. Instead of peeking at holdout metrics to hand-tune features, our automated kill-switch promoted `beta_binomial_networth` (ECE 0.0187, Brier 0.1898 vs 0.1949 baseline).
- **Verified across every layer:** 10/10 ETL `pytest` gates (including GRID license compliance), 4/4 live production Playwright E2E tests (Desktop 1440x900, Deep-Link `/brief`, Mobile 390x844, and exact 1-page A4 + US-Letter PDF output), 0 WebStorm `2026.3.2` findings across 22 source files, and 7/7 live `ijhttp` requests passing.

### What we learned

Statistical discipline beats flashy heatmaps. Showing coaches when **not** to trust a number (Summit 3g refusal, Omen Dark Cover origin-only rings, flat first-contact vs conditional post-plant splits) builds far more trust than painting smooth guesses onto every map. Pairing automated JetBrains inspections and live edge HTTP contracts with screenshot-based visual QA catches entire classes of defects that unit tests miss.

### What's next

- Add multi-map tournament veto comparisons and defender retake pathing from full post-plant 5Hz trajectories.
- Support custom team scrim JSONL ingestion locally through the existing `barrierdrop-etl` CLI without sending private scrim data to any cloud server.
- Expand the interactive Coach Guide with live team-vs-team matchup diffing for LAN tournament prep rooms.

---

## YouTube Upload Kit (Zero Angle Brackets, Ready to Paste)

- **YouTube Title:** `Barrierdrop - 3-Rule VALORANT Scouting Briefs from 1,983 Pro Games (Cloud9 x JetBrains 2026)`
- **YouTube Description (Clean, Zero `<` or `>`):**
```text
Barrierdrop turns 857 official GRID Esports VALORANT series (1,983 finished games, 40,601 rounds, 38 VCT & Game Changers teams, 13 original 60cm maps) into 1-page, 3-rule scouting briefs with explicit refusal gates.

Live App: https://barrierdrop.faizzz.web.id
Open-Source Repo (MIT): https://github.com/Faiz-abdurrachman/barrierdrop
AI Workflow Story: https://github.com/Faiz-abdurrachman/barrierdrop/blob/main/AI_SHOWCASE.md
Methodology & Proofs: https://github.com/Faiz-abdurrachman/barrierdrop/blob/main/METHODOLOGY.md

Built for the Cloud9 x JetBrains Sky's The Limit Hackathon 2026 (Category 1: VALORANT / Game Changers + Best AI-Powered Workflow Story) using WebStorm 2026.3.2 (0 inspection findings across 22 web/src files) and IntelliJ HTTP Client (12/12 live edge assertions passing).

Chapters:
0:00 The Buy-Phase Blind Spot
0:18 3-Step Match Prep Workflow
0:25 Live War-Table: 3 Rules + 1-Page Stage Card
1:06 Cloud9 Self-Scout & Summit 3-Game Hard Refusal
1:25 Audit Evidence Lab (179,284 5Hz Hits, 717 Folds, 5 Killed)
1:40 WebStorm 2026.3.2 & IntelliJ HTTP Client Verification
1:53 Barrierdrop Live War-Table

Note: Derived aggregates strictly follow GRID Esports LICENSE.md with zero raw feeds redistributed and zero Riot minimap PNGs used.
```
- **Manual Subtitles File:** `demo-video/out/barrierdrop-demo-2026.srt`
- **Devpost Cover Image (16:9):** `docs/devpost/cover-16x9.png`
- **Devpost Gallery Images:** `docs/screenshots/03-war-table-brief.png`, `docs/screenshots/04-c9-self-scout.png`, `docs/screenshots/05-summit-refused.png`, `docs/screenshots/06-audit-evidence.png`, `docs/screenshots/08-print-coach-card.png`
