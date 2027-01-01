# Barrierdrop: 3-Rule VALORANT Match Briefs

[![License: MIT](https://img.shields.io/badge/License-MIT-38bdf8.svg)](LICENSE)

> **Live Demo:** [https://barrierdrop.faizzz.web.id](https://barrierdrop.faizzz.web.id) · **Video Demo (2:03):** [https://youtu.be/kjRisRrivR8](https://youtu.be/kjRisRrivR8) · **Devpost:** [Barrierdrop](https://devpost.com/software/barrierdrop-3-rule-valorant-match-briefs)  
> **Track:** Cloud9 × JetBrains Sky's The Limit Hackathon 2026 — Category 1 (VALORANT / Game Changers) + Best AI-Powered Workflow Story  
> **Methodology & Proofs:** [METHODOLOGY.md](METHODOLOGY.md) · [AI_SHOWCASE.md](AI_SHOWCASE.md) · [docs/verified-metrics.json](docs/verified-metrics.json)

**Plot off-camera buy-phase traps, sub-7° 3D aim corridors, and Operator triggers across 1,983 pro VALORANT games.**

Broadcast VALORANT VODs miss freezetime Sentinel setups while the observer camera stays on spawn or replay graphics. Barrierdrop turns **857 official GRID Esports VALORANT series** (`817` valid series, `1,983` finished games, `40,601` rounds, `186,107` matched 5Hz damage hits) into **1-page, 3-rule match briefs** rendered on original `60 cm` Manhattan-orthogonal CAD blueprints (zero Riot Games minimap PNGs) — complete with explicit statistical refusals whenever physics or sample size cannot support a call.

---

## What Barrierdrop Delivers

1. **Card 01 — Off-Camera Buy-Phase Sentinel Anchor:** Extracts freezetime Sentinel utility placements (`in_grid: true`) grounded to `valorant-api` Site A/B/C hulls, surfaces un-anchored gaps (`< 5%`, e.g., **FlyQuest Red · Haven: Site A un-anchored 98.6%**, only `2/140` rounds), and separates flat intent-to-treat first-contact (`-0.4 pp`, `p = 0.529`, `n = 20,671`) from conditional post-plant conversion (`+3.5 pp`, `p = 1.6e-05`; 3-site `+4.1 pp`, `p = 0.00085`).
2. **Card 02 — 0–20s Calibrated 3D Aim Corridors + Class D Overlay Refusal:** Enforces a compile-time **4-Class Physics Honesty Contract** verified against **`179,284` 5Hz Class-A damage hits** (`6.65°` weighted angle, `±5.52m` 5-fold series-grouped `GroupKFold` CV MAE). Map-UI/phased-overlay abilities (`dark-cover`, `stars`, `nebula-dissipate`, `guided-salvo`, `sky-smoke`, `ruse`) plot hollow cast-origin rings and **explicitly withhold landing zones**.
3. **Card 03 — Operator Economy Trigger & 0–20s Window:** Tracks team sniper carriers and Defender NetWorth buy curves (`<$22k: 12.0%` → `$35k+: 58.1%`, `n = 36,644`), league `0–20s` Op swing (`69.7%` early kill → `51.8%` denied → `33.4%` punished `0–25s`, `n = 8,552` FB Op rounds), and pre-first-kill `3+` anti-Op utility (`+3.3 pp`, `p = 0.0029`, BH `q = 0.0067` — transparently marked observational with variable exposure-window caveat).
4. **C9 Self-Scout & Hard Sample Refusal:** Benchmarks **Cloud9 GC (`5Hz`)** and **Cloud9 VCT (`1Hz`)** against league medians — flagging **Cloud9 GC · Haven `91.4%` (`32/35`) Site C stacking** (`+31.8 pp` vs `59.6%` median, `4g MEDIUM FILM`) while hard-locking **Cloud9 GC · Summit (`3g` corpus `< 10` minimum)** to `REFUSED · OBSERVED CORRIDORS ONLY`.
5. **717-Fold Expanding Chronological Walk-Forward + Coach-Ready UX:** Evaluates `717` zero-leakage folds + `2026-02-28` holdout (`570 -> 247` series): Task A **`60.3%`** vs `57.7%` league prior / `42.1%` uniform (`Brier 0.5048 < 0.5216`); Task B automated `ECE <= 0.03` kill-switch promotes **`beta_binomial_networth` (`ECE 0.0187`, `Brier 0.1898 < 0.1949`)** alongside the `L2 Logistic` discriminative benchmark (`AUC 0.7693`, `ECE 0.0358 > 0.03`); Task C causal `[P25..P75]` containment **`53.1%`** across `168,312` 5Hz hits. Ships with a **Buy-Phase Breach Preloader**, **All 13 VALORANT Maps Interactive Roster**, **Interactive 5-Step Coach Guide & 60cm Map Legend**, **Slide-Over VOD Drawer**, and 1-click **Discord Markdown Copy**, **Local `.md` File Export**, and **1-Page Landscape A4 / US-Letter Print Coach Card**.

---

## Live Product Tour (v4.6)

![Barrierdrop War-Table 3-Rule Brief](docs/screenshots/03-war-table-brief.png)

| Buy-Phase Breach Preloader | Storytelling Landing & 13-Map Pool |
| :---: | :---: |
| ![Preloader](docs/screenshots/01-preloader.png) | ![Landing Hero](docs/screenshots/02-landing-hero.png) |

| Cloud9 Self-Scout (5Hz & 1Hz) | Summit Hard Refusal Gate (`3g < 10`) |
| :---: | :---: |
| ![C9 Self-Scout](docs/screenshots/04-c9-self-scout.png) | ![Summit Refused](docs/screenshots/05-summit-refused.png) |

| Audit Evidence (Physics, Hygiene, 717 Folds) | Interactive 5-Step Coach Guide & Map Legend |
| :---: | :---: |
| ![Audit Evidence](docs/screenshots/06-audit-evidence.png) | ![Coach Guide](docs/screenshots/07-coach-guide.png) |

<details>
<summary><strong>Preview 1-Page Landscape A4 / US-Letter Ink-Saver Print Coach Card</strong></summary>

![Print Coach Card](docs/screenshots/08-print-coach-card.png)

</details>

---

## Quickstart (Clean-Clone Reproduction - No Raw GRID Data Required)

Pre-built derived aggregates (`54` JSON files, **`291.6 KB` gzipped**) for the Top 38 VCT/GC teams and 13 CAD maps are committed in `web/public/data/` so judges can verify tests and build the web app immediately without downloading raw GRID feeds.

### 1. Run Frontend Locally & Verify Playwright E2E + 1-Page PDF

```bash
cd web
npm ci
npm run build
npm run preview      # serves production bundle at http://127.0.0.1:4173
npm run test:e2e     # 4/4 suite: Desktop 1440x900, Deep-Link /brief, Mobile 390x844, A4 + Letter 1-page PDF
```

### 2. Run ETL Tests, GRID License Compliance & Anti-Hardcoding Gates

```bash
uv sync --directory etl --extra dev
uv run --directory etl pytest -v          # 10/10 suite incl. test_grid_license_compliance.py & test_cad_transform.py
uv run --directory etl ruff check src tests
python3 scripts/check_no_hardcoded_stats.py
```

### 3. Rebuild Derived Aggregates From Raw GRID Starter Feeds (Optional)

Point `STL_DATA_DIR` at your local checkout of `cloud9esports/stl-hackathon-2026-grid-starter` (kept strictly outside this repository):

```bash
export STL_DATA_DIR=/path/to/stl-hackathon-2026-grid-starter
uv run --directory etl barrierdrop-etl audit-abilities
uv run --directory etl barrierdrop-etl build
```

- **Measured Full 857-Series Build:** `757s` (`~12.6 min`) streaming `817` valid series (`40,601` rounds, `186,107` 5Hz hits) + `9.84s` for `717` expanding walk-forward folds; peak parent RSS **`443.6 MB`**; output **`291.6 KB` gzipped** (`< 512 KB` budget). Pass `--all-teams` locally to emit all `160` teams instead of the public Top-38 cap.

---

## JetBrains Toolchain Integration

This repository ships ready-to-run JetBrains configurations inside `.idea/` and `.junie/`:

- **WebStorm `2026.3.2` (`WS-263.9005.87`):** Open the repository root directly; 5 shared Run Configurations (`.idea/runConfigurations/*.xml`) launch the Vite dev server, Playwright E2E suite, `pytest` license gate, full ETL build, and HTTP contract suite. Headless code inspection (`.idea/inspectionProfiles/Project_Default.xml`) caught 10 real CSS/TypeScript findings missed by `tsc` and continuously verified **0 findings across all 22 `web/src` files** in [`docs/jetbrains-workflow/webstorm-inspection-report.json`](docs/jetbrains-workflow/webstorm-inspection-report.json).
- **JetBrains IntelliJ HTTP Client (`ijhttp 2026.3`):** Run 7 live edge requests / 12 assertions (strict CSP + Trusted Types, 857-series manifest, Summit refusal, 717 folds, physics contract, zero raw GRID leaks) from WebStorm GUI or CLI:
  ```bash
  ijhttp --env prod --env-file .idea/httpRequests/http-client.env.json .idea/httpRequests/barrierdrop-contract.http
  ```
- **`.junie/guidelines.md` & JetBrains Air CLI `3.3.0`:** Repository guardrails enforced across AI-assisted edits; full workflow story and honest local `air 3.3.0` status documented in [AI_SHOWCASE.md](AI_SHOWCASE.md) and [docs/jetbrains-workflow/air-session-log.md](docs/jetbrains-workflow/air-session-log.md).

---

## Security & GRID License Compliance

- **Strict Browser Security (`web/public/_headers`):** `default-src 'none'`, `script-src 'self'`, `style-src 'self'`, `style-src-attr 'none'`, `media-src 'self'`, `frame-ancestors 'none'`, `require-trusted-types-for 'script'`, self-hosted WOFF2 fonts, zero external network origins, and zero raw HTML injection.
- **GRID `LICENSE.md §4(b) & §6`:** Zero raw `.zst`, `.jsonl`, `meta/*.csv`, `.parquet`, `.sqlite`, or `.duckdb` files committed anywhere in git history. Derived aggregates cap public payloads to Top 38 teams and `<= 5` flat summary VOD pointers per `(team, map)` with zero raw coordinates, timestamps, or event arrays.
- **Disclaimer:** Derived aggregates use official GRID Esports VDP hackathon starter feeds strictly for hackathon demonstration purposes per `LICENSE.md §6`. Not endorsed by Riot Games, Cloud9 Esports, JetBrains, or GRID Esports. Code is released under the [MIT License](LICENSE).
