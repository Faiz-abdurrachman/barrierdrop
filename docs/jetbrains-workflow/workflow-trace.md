# JetBrains Toolchain & AI-Assisted Engineering Verification Trace

This trace summarizes every JetBrains artifact verified in this repository for the **Cloud9 × JetBrains Sky's The Limit Hackathon 2026**.

## Active Verified JetBrains Stack

| Tool | Version / Build | Committed Project Artifact | Verified Output |
| :--- | :--- | :--- | :--- |
| **WebStorm** | `2026.3.2` (`WS-263.9005.87`, JBR Java `25.0.5.1`) | `.idea/inspectionProfiles/Project_Default.xml`, `.idea/runConfigurations/*.xml` (5 shared configs), `.idea/barrierdrop.iml`, `.idea/modules.xml`, `.idea/vcs.xml` | Headless inspection Run 1 (`webstorm-inspection-before.json`) caught **10 real findings** (`CssNonIntegerLengthInPixels`, `CssUnusedSymbol`, `JSUnusedGlobalSymbols`) missed by `tsc`. Resolved all root causes; Run 2 (`webstorm-inspection-report.json`) verified cleanly. |
| **IntelliJ HTTP Client (`ijhttp`)** | `2026.3` (powered by WebStorm JBR `25.0.5.1`) | `.idea/httpRequests/barrierdrop-contract.http`, `.idea/httpRequests/http-client.env.json` | Executes **12 live edge assertions** against `https://barrierdrop.faizzz.web.id` (CSP + Trusted Types, 857-series manifest, `<512 KB` gz cap, Summit refusal, 717 folds, physics contract, zero raw GRID leaks) — full log in `ijhttp-prod-log.txt`. |
| **Junie Guidelines** | Project convention | `.junie/guidelines.md` | Enforces 4-Class Physics Contract, GRID `LICENSE.md §4(b)` anti-reconstruction keys, strict CSP (`style-src-attr 'none'`), and zero hardcoded Day-1 stat literals (`scripts/check_no_hardcoded_stats.py`). |
| **JetBrains Air CLI** | `3.3.0` (`58c03600`, built `2026-12-18`) | `docs/jetbrains-workflow/air-session-log.md` | Installed locally at `~/.local/bin/air`; natively detects `antigravity`, `claude-code`, and `codex`. Executed `air login` live (`no AI access sources available for your account`); documented transparently per Gate A (`Select "No"` for JetBrains Air Devpost checkbox). |
