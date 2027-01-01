# Best AI-Powered Workflow Story — How Adversarial AI + JetBrains Tooling Built Barrierdrop

> **Submission:** Barrierdrop: 3-Rule VALORANT Match Briefs  
> **Live App:** [https://barrierdrop.faizzz.web.id](https://barrierdrop.faizzz.web.id)  
> **Repository:** [https://github.com/Faiz-abdurrachman/barrierdrop](https://github.com/Faiz-abdurrachman/barrierdrop)  
> **Evidence Artifacts:** [`docs/verified-metrics.json`](docs/verified-metrics.json) · [`docs/jetbrains-workflow/webstorm-inspection-before.json`](docs/jetbrains-workflow/webstorm-inspection-before.json) · [`docs/jetbrains-workflow/webstorm-inspection-report.json`](docs/jetbrains-workflow/webstorm-inspection-report.json) · [`docs/jetbrains-workflow/ijhttp-prod-log.txt`](docs/jetbrains-workflow/ijhttp-prod-log.txt) · [`docs/jetbrains-workflow/air-session-log.md`](docs/jetbrains-workflow/air-session-log.md)

Most hackathon AI stories boast about how fast an LLM generated boilerplate. Generating code was never the hard part of scouting **857 pro VALORANT GRID Esports series** (`40,601` valid rounds, `186,107` 5Hz damage hits). The hard part was **stopping our own statistical hallucinations, physics bugs, license leaks, and subtle UI defects before they shipped**.

I paired an adversarial multi-agent review loop (isolated Engineer, Critic/Judge, and Narrative roles governed by [`.junie/guidelines.md`](.junie/guidelines.md)) with **WebStorm `2026.3.2`**, **JetBrains IntelliJ HTTP Client (`ijhttp 2026.3`)**, **Playwright visual inspection**, and **pytest contract gates**. Every single major architectural upgrade in Barrierdrop came from an automated tool or critic proving our first instinct wrong.

---

## 1. Five Hypotheses We Killed Before Shipping

Instead of cherry-picking impressive numbers from raw telemetry, every tactical claim had to survive empirical probing across the full `817`-valid-series corpus (`1,983` finished games):

1. **`KILL-01` — "`in_grid: false` recovers hidden buy-phase setups" (DEAD):**  
   Early exploratory notes assumed `in_grid: false` rows held off-camera buy-phase casts. Auditing all **`109,403`** `in_grid: false` rows across `817` series proved **`109,332` (`99.94%`)** fired inside `[-2.0s, +1.5s]` around `round_started_freezetime` (inter-round signature recharge resets) and **`0` (`0.0%`)** were active freezetime anchors. We scrubbed all inter-round resets and sourced buy-phase Sentinel anchors cleanly from `in_grid: true` freezetime casts.
2. **`KILL-02` — "Interpolate 2D/3D frame gaps across constant 7.9m lag" (DEAD):**  
   True median 2D-to-3D lag measured `0.72–1.07m` (`7.9m` was a single Neon sprint outlier), while VCT Americas 2025 runs at **`1Hz`** (`1200ms` gaps) where linear interpolation drags player traces through solid map walls. We banned cross-gap interpolation, locked nearest-frame snapping (`1,968` snapped, `1,148` rejected), and surfaced **`5Hz · 3D Ray`** vs **`1Hz · Nearest Frame`** as an interactive top-bar pill.
3. **`KILL-03` — "Early contact speed (0–15s vs 15–30s vs 30s+) predicts round wins" (DEAD):**  
   Full-buy Haven audit returned flat win rates (`52.0%` vs `52.8%` vs `52.0%`, `p = 0.63`). We deleted the planned tempo card before writing a single line of React.
4. **`KILL-04` — "Universal 0 cm/s 3D ballistic projection works for all utilities" (DEAD):**  
   Only Astra `stars` is stationary (**`0.0 cm/s` median** across `71,181` casts). Omen `dark-cover` (`125,099` casts, **`120.6 cm/s`**), Tejo `guided-salvo` (`21,181`, **`158.1 cm/s`**), Brimstone `sky-smoke` (`18,660`, **`116.9 cm/s`**), and Astra `nebula-dissipate` (`27,499`, **`240.8 cm/s`**) are placed on tactical map overlays while moving, decoupling target location from the 3D view vector; Harbor `high-tide` (`2,007` casts, **`251.0 cm/s`**) casts along the camera ray while moving. That killed universal landing dots and produced our compile-time **4-Class Physics Honesty Contract** (`D_OVERLAY_REFUSED` plots hollow cast-origin rings and withholds landing zones; verified Class-A hits achieved **`6.65°`** weighted angle and **`±5.52m`** 5-fold CV MAE across **`179,284`** 5Hz hits).
5. **`KILL-05` + Immortal-Time Exposure Audit (Caught During Stage-3 Adversarial Red-Team):**  
   When the full `817`-series run completed, our adversarial Judge agent interrogated two headline lifts:
   - *Card 01 Collider Split:* `Planted-FB Avoid-Sentinel (>20m)` showed `+3.5 pp` (`p = 1.6e-05`, `n = 13,539`; 3-site `+4.1 pp`), whereas **`All-FB First-Contact` was completely flat (`-0.4 pp`, `p = 0.529`, `n = 20,671`)**. Rather than hiding the null result, we reordered Card 01 to **lead with flat intent-to-treat first-contact** and label `+3.5/+4.1 pp` strictly as **conditional post-plant conversion**.
   - *Card 03 Immortal-Time Caveat:* Conditioning anti-Op utility strictly pre-first-kill (`t_cast < t_first_kill`, 5v5 alive) dropped naive raw `+4.8 pp` to `+3.3 pp` (`p = 0.0029`, BH `q = 0.0067`), removing post-kill survivorship — **yet the Critic flagged that variable `[0, min(20s, t_fk)]` still suffers immortal-time truncation** (an early `t=5s` Op pick cuts attacker cast opportunity). Instead of claiming causal proof, Card 03 and `Audit Evidence` mark `+3.3 pp` strictly as an **observational association with an exposure-window caveat**.
   - *Coaching Tell Reframing:* The Critic also noticed our default landing hero (`FlyQuest Red · Haven`, `12g HIGH FILM`) had `58.6%` Site B anchoring (`-1.0 pp` below the `59.6%` Haven league median — visually unremarkable), while burying the real tactical bomb: **`Site A un-anchored 98.6% (2/140 defense rounds)`**. We added a dynamic `< 5%` `Un-anchored gap` detector in `BriefCards.tsx` that automatically elevates that tell.

---

## 2. Refusing Holdout Peeking & Fixing an O(N²) Performance Wall

Two real engineering hurdles during the full `857`-series ETL build reinforced why verification scripts beat prompt guesswork:

- **O(N²) Walk-Forward Rescue (`23+ min` Stall → `9.84s`):** Our first full-corpus run of `walkforward.py` stalled for 23 minutes on Task C because `np.percentile` recomputed residual quantiles inside the inner `186,107`-hit loop across `717` expanding folds. Profiling exposed the quadratic hotspot immediately; hoisting Ridge fits and residual quantiles once per series `t` per active ability dropped the entire `717`-fold + `2026-02-28` holdout run to **`9.84s`** while capping parent RSS at **`443.6 MB`** (`757s` / `~12.6 min` total end-to-end streaming build).
- **Honest `ECE <= 0.03` Kill-Switch on Task B:** Across `32,448` out-of-sample rounds, warm-started `L2 Logistic` scored the best `ROC-AUC` (`0.7693`) and `Brier` (`0.1845`), **but tripped `ECE = 0.0358 > 0.03`** because linear logit over-predicts above `$35k` where real Operator rates plateau at `58.1%`. Our CTO agent rejected post-hoc quadratic tuning after seeing holdout metrics — keeping our automated `ECE <= 0.03` kill-switch active to promote **`beta_binomial_networth` (`ECE = 0.0187`, `Brier = 0.1898 < 0.1949` League NW)** while transparently displaying both models in Tab 3.

---

## 3. Real JetBrains Verification Loops (Before → After Proof)

We did not drop a `.idea` folder in at the last minute. JetBrains tools caught and verified real issues at three distinct stages:

### A. WebStorm `2026.3.2` (`WS-263.9005.87`) Headless Inspection: `10 Findings → 0 Findings`
Even after `tsc --noEmit` and `vite build` exited `0`, running WebStorm `2026.3.2` headless inspection (`inspect.sh`) against `web/src/` using [`.idea/inspectionProfiles/Project_Default.xml`](.idea/inspectionProfiles/Project_Default.xml) uncovered **10 real code-quality issues** recorded verbatim in [`docs/jetbrains-workflow/webstorm-inspection-before.json`](docs/jetbrains-workflow/webstorm-inspection-before.json):
- `CssNonIntegerLengthInPixels` (`web/src/styles.css:115` — fractional `stroke-width: 4.5px`)
- `8 × CssUnusedSymbol` (dead `.tabular-nums` and `.cad-layer-3` selectors, plus dynamic template-literal `.meter-fill-${tone}` classes that broke static CSS resolution)
- `JSUnusedGlobalSymbols` (`web/src/types/schema.ts:203` — dead exported type alias `AbilityRenderRecord`)

Refactoring `SvgMeterBar.tsx` to static `.meter-fill[data-tone="..."]` CSS selectors, rounding stroke widths to integer pixels, and removing dead CSS/TS symbols drove Run 2 cleanly to **`0` findings (`0` errors, `0` warnings)** — archived in [`docs/jetbrains-workflow/webstorm-inspection-report.json`](docs/jetbrains-workflow/webstorm-inspection-report.json).

### B. JetBrains IntelliJ HTTP Client (`ijhttp 2026.3`): `12/12` Live Production Assertions
Using WebStorm's bundled JBR Java `25.0.5.1` runtime, [`.idea/httpRequests/barrierdrop-contract.http`](.idea/httpRequests/barrierdrop-contract.http) executes **12 live edge assertions** against `https://barrierdrop.faizzz.web.id` — verifying HTTP `200`, strict CSP (`style-src-attr 'none'`, `require-trusted-types-for 'script'`, `frame-ancestors 'none'`), `857`-series manifest + `< 512 KB` gzip budget (`291.6 KB`), `Summit (n=3)` hard refusal, `717` folds, 4-Class physics contract, `<= 5` license-safe VOD pointers, safe SVG path regexes, and `404`/non-CSV anti-redistribution probe (`/meta/games.csv`). Full execution trace lives in [`docs/jetbrains-workflow/ijhttp-prod-log.txt`](docs/jetbrains-workflow/ijhttp-prod-log.txt).

### C. Honest Local Tooling Verification (`air 3.3.0` Reality Check)
During planning, an agent proposed `air worktree` subcommands. Installing `/home/faiz/.local/bin/air` (`v3.3.0`, built `2026-12-18`) and running `air status` locally immediately proved that **`air` CLI is JetBrains' AI Platform Gateway & Agent Manager** (natively detecting local `antigravity`, `claude-code`, and `codex`), not a git worktree wrapper. We documented the verbatim `air 3.3.0` output transparently in [`docs/jetbrains-workflow/air-session-log.md`](docs/jetbrains-workflow/air-session-log.md) without fabricating OAuth gateway logs.

---

## 4. Visual QA Loop: Catching What Green Unit Tests Missed

Passing our initial `3/3` Playwright E2E suite (later expanded to `4/4` with deep-link `/brief` coverage: Desktop `1440×900`, Mobile `390×844`, and `pageCount === 1` on both A4 Landscape and US-Letter Landscape PDFs) was not our stop gate. Visually inspecting all 8 rendered screenshots + our 6-map CAD contact sheet caught **4 subtle UI defects**:
1. Anchor percentage labels (`1%`, `6%`) collided with `Site A`/`Site B` text on Haven → moved percentages to side-offset halo labels (`paint-order: stroke`).
2. Absolute-positioned bottom CAD legend covered `Site C` on `390px` mobile and `Atk Spawn` on `Summit` → promoted the legend into a dedicated non-overlapping footer strip beneath the `<svg>`, and shifted the `OBSERVED CORRIDORS ONLY` banner out of the center play area to the top-right.
3. Card 01 header wrapped `"rds"` onto an orphan line on `390px` mobile → locked `shrink-0 whitespace-nowrap`.
4. `150ms` `transition-colors` on map & audit sub-tab buttons caused 1-frame active-border ghosting on fast switches → removed border transition lag for instantaneous Swiss-grid snapping.

Running the exact same Playwright E2E suite directly against live Cloudflare Pages (`https://barrierdrop.faizzz.web.id`) with strict `consoleErrors === []` caught two production-only CSP collisions that local `vite preview` never saw: Vite's default `4 KB` `assetsInlineLimit` inlined small `@fontsource` subsets as `data:font/woff2` URIs (tripping `font-src 'self'`), and zone-level Cloudflare Web Analytics injected `beacon.min.js` (tripping `script-src 'self'`). Instead of loosening our CSP, we set `assetsInlineLimit: 0` (also cutting `style.css` gzipped size sharply) and applied a host-scoped Cloudflare Zone Configuration Rule (`http_config_settings` phase, `disable_rum: true` for `http.host eq "barrierdrop.faizzz.web.id"`), achieving **zero console/CSP errors in live production** across Desktop, Mobile, and 1-page Landscape Print.

---

## 5. Human-in-the-Loop UX Refinement & Continuous JetBrains Gates (v4.0 -> v4.6)

After locking the data pipeline, six live user-review iterations shaped the product into a coach-ready experience while keeping **WebStorm `2026.3.2` headless inspection at `0` findings across all 22 `web/src` files**:

- **Route Split & Brand Identity (`v4.0` -> `v4.1`):** Split the storytelling landing (`/`) from the dedicated War-Table routes (`/brief`, `/self-scout`, `/audit`), replaced stark white cards with calm Obsidian-Teal & Crimson tactical dossier surfaces, and added a royalty-free self-hosted soundtrack (`/audio/barrierdrop-theme.mp3`, `media-src 'self'`).
- **Buy-Phase Breach Preloader & Real `.md` Export (`v4.2` -> `v4.4`):** Built a GSAP-choreographed Buy-Phase Breach preloader overlaying Haven's live 60cm CAD wireframe and buy-phase barrier walls (`cad.barrier_paths`), caught a broken asset URL (`/art/hero-bg.webp` -> `/art/hero-world-bg.webp`) via live production Playwright E2E (`consoleErrors === []`), then stripped all noisy corner telemetry text after screenshot review. Added real local `.md` download export alongside Discord copy and 1-page print.
- **Interactive 5-Step Coach Guide & Site-Wide Copy Declutter (`v4.5` -> `v4.6`):** Added [`WarTableGuideModal`](web/src/components/WarTableGuideModal.tsx) with an inline SVG 60cm map legend and live "Try It" shortcuts, then executed a site-wide editorial cut removing `-175` lines (`-14.4 kB`) of redundant prose across Landing, `/brief`, `/self-scout`, `/audit`, and the footer while keeping `4/4` live Playwright E2E tests, `7/7` `ijhttp` requests, `10/10` `pytest` checks, and `0` WebStorm findings green on every push.
