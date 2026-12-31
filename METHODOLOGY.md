# Barrierdrop Methodology & Statistical Verification

**Scope:** Reproducible documentation of every telemetry guard, physical transformation, causal de-biasing audit, and out-of-sample walk-forward model executed by `barrierdrop-etl` over the official **Cloud9 × JetBrains Sky's The Limit Hackathon 2026** GRID Esports VALORANT starter corpus.

All metrics in this document match `/docs/verified-metrics.json` and `web/public/data/audit_metrics.json`, generated directly from the full **857-series** run (`817` valid series, `1,983` valid finished games, `40,601` valid rounds, `186,107` matched 5Hz damage hits).

---

## 1. Corpus Scope & 8-Guard Telemetry Hygiene

Raw feeds are read strictly out-of-tree via `STL_DATA_DIR` and never committed to git. Every series passes eight deterministic guards before entering any aggregate:

1. **Session Validity & Cadence Separation:** Of `857` raw VALORANT series, `40` invalid/incomplete series are excluded, leaving **`817` valid series (`1,983` valid finished games, `40,601` valid rounds)**. VCT Americas 2025 feeds (`106` series) sample player movement at **`1Hz`** (`<= 1200ms` nearest-frame snap ceiling); Game Changers 2026 and Masters Toronto feeds (`711` series) sample at **`5Hz`** (`<= 500ms` snap ceiling). Barrierdrop never interpolates across cadence gaps and surfaces `1Hz · Nearest Frame` vs `5Hz · 3D Ray` explicitly in the UI.
2. **Dual-Session Split Handling:** Split feeds restarting on `grid-started-feed` are isolated cleanly (`0` corrupted merges).
3. **Rolled-Back Game Purge:** **`71` rolled-back / remade games** are excluded so restarted maps never double-count rounds or contaminate team tendencies.
4. **Merged-Game Map Anomaly Isolation:** Cross-map bleed events inside single game IDs are isolated cleanly (`0` silent map cross-contamination).
5. **Null Supplement Ability Recovery:** Supplement rows with null ability slugs are recovered from parent game events when unambiguous (`0` unresolved nulls in valid cast joins).
6. **Nearest-Frame Snap vs Gap Rejection:** Instead of linear interpolation (which draws ghosts through map walls across 1Hz gaps), supplement frames snap to the nearest valid state within the cadence ceiling: **`1,968` `gap_exceeded` frames snapped** cleanly and **`1,148` frames exceeding the ceiling rejected**.
7. **`in_grid: false` Inter-Round Reset Scrub:** Across all `817` valid series, **`109,403` `in_grid: false` supplement rows** were audited: **`109,332` (`99.94%`)** occurred in `[-2.0s, +1.5s]` around `round_started_freezetime` (signature ability recharge resets between rounds), **`0` (`0.0%`)** were active freezetime anchors, and `71` fell into other excluded states. Off-camera buy-phase Sentinel setups come strictly from `in_grid: true` casts recorded during freezetime (`t <= freezetime_end`) before broadcast observers cut to live action.
8. **Exhaustive Ability Coverage Audit:** `barrierdrop-etl audit-abilities` scanned all `111` distinct ability slugs across `857` series (including 2025–2026 additions `nebula-dissipate`, `light-speed`, Veto's `crosscut`/`interceptor`/`chokehold`, `devour`, `storm-surge`, and Miks's `waveform`/`m-pulse`/`harmonize`/`bassquake`), verifying **0 high-volume unmapped abilities**.

---

## 2. Original `valorant-api` Oriented 60 cm CAD Blueprints (Zero Riot PNGs)

Barrierdrop renders **zero** Riot Games minimap PNGs or raster assets. Every map blueprint is synthesized deterministically from valid player navigation footprints:

- **Canonical Axis Orientation:** VALORANT's Unreal Engine world axes (`X, Y`) are swapped and negated relative to standard overhead map orientation. Barrierdrop uses the published affine transform parameters (`xMultiplier`, `yMultiplier`, `xScalarToAdd`, `yScalarToAdd`) and `Site A / B / C` centroids from `valorant-api.com/v1/maps` (metadata JSON only; zero images) stored in `etl/domain/zones.json` for all **13 maps** (including `Corrode` and `Summit`):
  - `u = y * xMultiplier + xScalarToAdd`
  - `v = x * yMultiplier + yScalarToAdd`
  - `svg_x = u * 1000`, `svg_y = v * 1000`
- **60 cm Manhattan-Orthogonal Contouring + RDP Simplification:** Valid player positions are rasterized onto a `60 cm` world grid, morphologically closed to seal micro-gaps, contoured into clean floor loops and interior pillars, simplified via Ramer-Douglas-Peucker, and emitted as schema-validated SVG path strings (`web/public/data/maps/<map>.json`) rendered directly as native React JSX `<svg>` (passing `style-src-attr 'none'` and `require-trusted-types-for 'script'`).
- **Orientation Verification (`test_cad_transform.py`):** Every map verifies that plant-derived Site A/B/C centroids match the `valorant-api` anchors within `<= 22m` AND strictly `< 0.35 × min_inter_site_distance` (Haven `1.55–2.39m`; Summit `2.44–4.78m`), mathematically proving **0% site-swap error** across all 13 maps. Maps with `< 15` corpus games (`Summit`, `3g`) automatically switch to dashed `OBSERVED CORRIDORS ONLY` geometry with a 45° architectural hatch overlay.

---

## 3. Compile-Time 4-Class Physics Honesty Contract

Not every VALORANT ability obeys 3D ballistic projection. Barrierdrop classifies every ability in `etl/domain/agents.json` into four physical classes verified against **`186,107` 5Hz damage hits** (`179,284` verified Class-A hits after `< 30` hit downgrades):

| Physics Class | Behavior in Barrierdrop | Full-Corpus Verification |
| :--- | :--- | :--- |
| **`A_BALLISTIC_CORRIDOR`** | Plots calibrated `[P25..P75]` landing corridor cone + directional origin ray using 5-fold series-grouped `GroupKFold` Ridge range calibration (`< 30` matched hits automatically downgrade to Class C). | **`179,284` matched 5Hz hits** across 11 verified abilities. Weighted median aim angle **`6.65°`**, weighted 5-fold CV MAE **`±5.52m`**, nominal 50% band containment **`48.8%–50.3%`**. Top volume: `snake-bite` (`61,175` hits, `med_cos 0.9926`, `6.97°`, `±5.90m`), `hot-hands` (`39,592`, `6.37°`, `±4.68m`), `nanoswarm` (`29,356`, `6.75°`, `±6.00m`), `incendiary` (`28,785`, `6.11°`, `±5.68m`). |
| **`B_PLACEABLE_ANCHOR`** | Buy-phase Sentinel traps/turrets/cameras (`trapwire`, `cyber-cage`, `alarmbot`, `turret`, `trademark`, `barrier-mesh`, `arc-rose`, `shear`, `crosscut`, `interceptor`) anchored at exact freezetime placement coordinate (`in_grid: true`). | Grounded to nearest Site A/B/C hull via `valorant-api` centroids across `40,601` valid rounds. |
| **`C_RAY_LINEUP`** | Non-damaging or variable-detonation projectiles (`recon-bolt`, `fault-line`, `curveball`, `seize`, flashes, walls, and Harbor `high-tide` at **`251.0 cm/s` median**, `2,007` casts). Plots directional origin + cast vector **only** — no guessed landing dot. | Kinematic stratification tags `5Hz` casts into `STATIONARY_LINEUP` (`<= 25 cm/s`), `MOVING_CAST`, or `RUN_THROW` (`>= 200 cm/s`); `1Hz` casts explicitly tagged `1HZ_UNSTRATIFIED`. |
| **`D_OVERLAY_REFUSED`** | Map-UI / phased-overlay abilities whose target click is physically decoupled from the caster's 3D view ray (`stars`, `dark-cover`, `nebula-dissipate`, `guided-salvo`, `sky-smoke`, `ruse`, `from-the-shadows`, `orbital-strike`, `cosmic-divide`). Plots hollow cast-origin ring only and **explicitly withholds landing zone**. | Verified across `> 280k` casts: only Astra `stars` is stationary (**`0.0 cm/s` median**, `70.0%` zero-speed across `71,181` casts); Omen `dark-cover` (`125,099` casts, **`120.6 cm/s`**), Astra `nebula-dissipate` (`27,499`, `240.8 cm/s`), Tejo `guided-salvo` (`21,181`, `158.1 cm/s`), and Brimstone `sky-smoke` (`18,660`, `116.9 cm/s`) are cast while moving on overlays. |

---

## 4. Causal De-Biasing & Transparent Statistical Caveats

League-wide Full-Buy precedent (`n = 26,236` full-buy rounds, excluding pistols and eco rounds) is strictly separated from team-specific tendencies (`Scope: League-Wide Full-Buy · Not Rival-Only`) and adjusted with Benjamini-Hochberg FDR `q`-values across all primary hypothesis tests.

### 4.1 Card 01 — Anti-Collider Split (Intent-to-Treat vs Conditional Post-Plant)

Evaluating "attacking away from the buy-phase Sentinel anchor (`> 20m`)" solely on planted rounds conditions on a post-treatment collider (surviving to plant). Barrierdrop therefore computes and displays **both** arms explicitly:

- **Intent-to-Treat All-FB First-Contact (`n = 20,671`):** **FLAT** — `50.1%` away vs `50.5%` into anchor (**`-0.4 pp`**, `p = 0.529`, BH `q = 0.617`; 3-site `-1.0 pp`, `p = 0.374`, `n = 8,950`; 2-site `-0.4 pp`, `p = 0.712`, `n = 11,721`). Calling "avoid Sentinel" at freeze-time does **not** grant a free opening-skirmish win-rate lift — logged explicitly as `KILL-05`.
- **Conditional Post-Plant Conversion (`n = 13,539`):** Once attackers succeed in planting `> 20m` away from the buy-phase Sentinel anchor, post-plant win rate rises to **`69.0%` vs `65.5%`** (**`+3.5 pp`**, `p = 1.6e-05`, BH `q = 0.000112`); **3-Site (`Haven/Lotus`, `n = 6,106`) = `+4.1 pp`** (`69.3%` vs `65.2%`, `p = 0.000848`); **2-Site (`n = 7,433`) = `+3.1 pp`** (`68.8%` vs `65.7%`, `p = 0.005683`).

### 4.2 Card 03 — Operator Economy Curve, 0–20s Swing & Immortal-Time Caveat

- **Defender NetWorth Buy Ramp (`n = 36,644` non-pistol defense rounds):** `<$22k: 12.0%` → `$22k–$28k: 25.2%` → `$28k–$35k: 43.6%` → `$35k+: 58.1%`.
- **Full-Buy `0–20s` Operator Outcome Swing (`n = 8,552` FB Op rounds):**
  - Early `0–20s` Op kill (`1,388` rds): **`69.7%`** Defender WR
  - Op denied `0–20s` (`6,192` rds): **`51.8%`** Defender WR
  - Op punished `0–25s` (`1,073` rds): **`33.4%`** Defender WR (**`36.3 pp` swing** between early pick and early punish)
- **Pre-First-Kill Anti-Op Utility (`t_cast < t_first_kill`, 5v5 alive) & Exposure-Window Caveat:**
  - Unconditioned `0–20s` `>= 3` anti-Op casts show a naive **`+4.8 pp`** Attacker WR jump (`p = 0.00003`) inflated by post-kill survivorship.
  - Restricting counts strictly to casts **before the first kill** (`t_cast < t_first_kill`, 5v5 alive) reduces the association to **`+3.3 pp`** (`48.9%` vs `45.7%`, `p = 0.00285`, BH `q = 0.00665`).
  - **Honest Immortal-Time Caveat:** Because `[0, min(20s, t_fk)]` varies with kill timing, an early `t = 5s` Op pick truncates attacker cast opportunity (mechanically pushing `< 3` casts into the losing arm), while quiet 20-second opens allow `>= 3` casts to accumulate. Barrierdrop therefore presents `+3.3 pp` strictly as a **pre-first-kill observational association with a variable exposure-window caveat**, never as causal proof.

---

## 5. `717`-Fold Expanding Chronological Walk-Forward + `2026-02-28` Future Holdout

To guarantee zero temporal leakage, `walkforward.py` sorts all `817` valid series chronologically, burns in on the first `100` series, and evaluates **`717` expanding chronological folds** (`train = 0..t-1`, `test = series t`), alongside a strict **`2026-02-28` calendar holdout** (`570` train series → `247` unseen 2026 series):

| Task | Model & Gate | Expanding `717`-Fold Result | `2026-02-28` Holdout (`247` series) |
| :--- | :--- | :--- | :--- |
| **Task A — Sentinel Anchor Persistence** | Online Dirichlet-Multinomial vs League Prior & Uniform | **`n = 20,969` rounds:** Model Brier **`0.5048`** beats League Prior (`0.5216`, `BSS +0.0322`) and Uniform (`0.5787`). Top-1 **`60.3%`** vs `57.7%` League vs `42.1%` Uniform (`p < 1e-12`). Beats League Prior across **`1Hz` (`64.4%` vs `61.7%`)**, **`5Hz` (`59.8%` vs `57.1%`)**, and ALL prior-game strata (`1g`: `63.0%`, `2-3g`: `62.9%`, `4+g`: `56.8%`). | **`n = 7,089` rounds:** Model Brier **`0.5287`** < League (`0.5434`); Top-1 **`58.0%`** vs `53.3%` League vs `40.5%` Uniform. |
| **Task B — Operator Buy-Trigger Calibration** | Warm-started L2 Logistic vs Beta-Binomial NetWorth (auto-gated **`ECE <= 0.03`**) | **`n = 32,448` rounds (`35.5%` base rate):** L2 Logistic hits best discriminative **`Brier 0.1845`** & **`ROC-AUC 0.7693`** (`BSS +0.1949` vs clim / `+0.0534` vs League NW), **but `ECE = 0.0358 > 0.03`** due to linear-logit tail overconfidence as Op rate plateaus at `58.1%` above `$35k`. Rather than retroactively tuning on holdout, the automated `ECE <= 0.03` kill-switch promoted **`beta_binomial_networth`** (**`ECE = 0.0187 <= 0.03`**, **`Brier 0.1898 < 0.1949`** League NW). | **`n = 10,787` rounds (`38.45%` shifted base rate):** Logistic **`ROC-AUC 0.7741`** (`Brier 0.1873 < 0.1942` League NW), `ECE 0.0347`; under regime shift (`+3.0 pp` base-rate drift), gate auto-selects **`empirical_networth_lookup`**. |
| **Task C — 5Hz Corridor Causal Containment** | Online Ridge + causal residual `[P25..P75]` (gate `43%–57%`) | **`n = 168,312` causal 5Hz hits:** Median angle **`6.62°`**, out-of-sample MAE **`±5.58m`**, `[P25..P75]` containment **`53.1%`** (**PASS** inside `[43%, 57%]` nominal `50%` target). | Covered continuously across all expanding 5Hz folds. |

---

## 6. 4-Tier Film Ladder & GRID License Anti-Reconstruction Contract

- **Sample-Size Honesty Ladder:**
  - **`HIGH_FILM`:** `>= 6` valid team games on map (`>= 10` corpus map games, `>= 8` defense full-buy rounds).
  - **`MEDIUM_FILM`:** `4–5` valid team games (surfaces `MEDIUM FILM · Wider CI` banner; e.g., `Cloud9 GC · Haven 4g`).
  - **`LOW_FILM`:** `2–3` valid team games (surfaces raw fraction `k/n` ahead of `%` + amber `LOW FILM · Verify VOD` banner).
  - **`REFUSED`:** Triggered when `map_corpus_games < 10`, `valid_team_games < 2`, or `def_fb_rounds < 8`. Locks all 3 rule cards to `null` and shows the redirect CTA (e.g., **`Cloud9 GC · Summit`** at `3` corpus games renders `REFUSED · 3 Corpus Games` + `OBSERVED CORRIDORS ONLY`).
- **GRID `LICENSE.md §4(b) & §6` Enforcement (`test_grid_license_compliance.py`):**
  - Zero raw `.zst`, `.jsonl`, `meta/*.csv`, `.parquet`, `.sqlite`, or `.duckdb` files in repository tree or git history.
  - Public web payload capped at **Top 38 VCT/GC teams** (`291.6 KB` gzipped total across all `54` JSON files; `--all-teams` CLI flag retained for local research).
  - Every `(team, map)` emits at most **5 flat summary VOD jump pointers** using banded networth (`"$28k-$35k"`), coarse clock windows (`"0-20s"`), and neutral sector labels — recursively verified to contain **0 banned raw keys** (`early_casts_0_20s`, `clock_sec`, `in_grid`, `view_x/y/z`, `pos_x/y/z`, `raw_networth`).
  - Derived aggregates are strictly for hackathon demonstration only per GRID Starter Data `LICENSE.md §6`.
