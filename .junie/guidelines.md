# Barrierdrop — JetBrains Junie & AI Agent Engineering Guidelines

## 1. Non-Negotiable GRID License Boundary (`LICENSE.md §1, §3, §4(b), §6`)
- NEVER commit `.zst`, `.jsonl`, `meta/*.csv`, `.parquet`, `.sqlite`, or `.duckdb` files anywhere in this repository.
- Read raw telemetry strictly from the external `$STL_DATA_DIR` directory outside this repo.
- Public derived payloads under `web/public/data/` MUST stay `< 500 KB` gzipped total, cap committed `teams/*.json` to `Top 36–40` VCT/GC teams (`--all-teams` supported locally), cap VOD pointers to `<= 5` flat summary records per `(team, map)`, and contain ZERO raw coordinates (`cm`), ZERO `clock_sec`, ZERO `in_grid`, ZERO `early_casts_0_20s[]`, and ZERO raw networth integers.
- Always run `uv run --directory etl pytest tests/test_grid_license_compliance.py` before committing.

## 2. 4-Class Physics Honesty & Statistical Rigor Contract
- NEVER fabricate landing dots or ballistic trajectories for `D_OVERLAY_REFUSED` abilities (`stars`, `dark-cover`, `sky-smoke`, `ruse`, `nebula`, `orbital-strike`, `guided-salvo`, `from-the-shadows`, `neural-theft`, `seek-and-destroy`, `cosmic-divide`). Their target selection is decoupled from the caster's 3D `view` vector (only Astra `stars` has `0.0 cm/s` median speed).
- Harbor `high-tide` belongs strictly in `C_RAY_LINEUP` (aim ray only).
- NEVER pool `1Hz` (VCT Americas 2025) movement into `5Hz` kinematic velocity classification; NEVER interpolate across `gap_exceeded`.
- NEVER claim `in_grid: false` recovers hidden buy-phase setups; real buy-phase Sentinel setups are `in_grid: true` during freezetime, while `in_grid: false` bursts in `[-2.0s, +1.5s]` of `round_started_freezetime` are inter-round resets.
- Separate `team_observed` metrics visually and structurally from `Full-Buy League Precedent (Not Rival-Only)`. Enforce the canonical 4-tier Film & Refusal gate (`G_map < 10` hard-refuses `Summit n=3`).

## 3. Frontend Security, Zero-Hardcode & Swiss Obsidian UI Contract
- ZERO `.innerHTML`, ZERO `dangerouslySetInnerHTML`, ZERO `DOMParser`, and ZERO inline `style={{...}}` attributes anywhere in `web/src/` (strict `style-src-attr 'none'` + `require-trusted-types-for 'script'`).
- Render CAD maps exclusively from schema-validated `maps/<map>.json` via native React JSX `<svg>` and dynamic bars via pure SVG `<rect>` attributes.
- NEVER hardcode corpus statistics in `web/src/` — bind 100% to ETL JSON and verify with `scripts/check_no_hardcoded_stats.py`.
- Zero copyrighted Riot minimap PNGs or agent portraits. Zero Unicode emojis in DOM or Discord export.
