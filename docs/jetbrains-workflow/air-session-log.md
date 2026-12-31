# JetBrains Air CLI `3.3.0` — Local Installation & Auth Gate Log

**Honesty Boundary:** Every line below is verbatim output captured from local CLI execution on Linux (`x86_64`). No synthetic session logs or fabricated gateway traces are included.

## 1. Installed Binary Verification

```text
$ /home/faiz/.local/bin/air --version
air 3.3.0 (commit: 58c03600d946e361b549a2120b79b20374c5ed01, built: 2026-12-18T14:03:35Z)
```

## 2. Live `air status` Output (Agent Auto-Discovery + Auth Gate)

```text
$ /home/faiz/.local/bin/air status
⠶ Auth       not connected
⠶ Proxy      stopped
⣿ Version    3.3.0
⣿ Track      stable

Agents
⠶ Junie junie                        not installed
⠤ Claude Agent claude-code           installed     · not configured
⠤ Codex codex                        installed     · not configured
⠤ Antigravity antigravity beta       installed     · not configured
⠶ Pi pi beta                         not installed
⠶ GitHub Copilot copilot beta        not installed
⠶ Claude Desktop claude-desktop beta not installed

Authentication can't be refreshed — run `air logout` then `air login` to re-authenticate
```

## 3. Gate-A Live OAuth Check (`2026-12-31 21:28 WIB`)

Running `/home/faiz/.local/bin/air login` interactively on a standard JetBrains account (post-Dec 29 hackathon AI Ultimate promo exhaustion) returned:

```text
Login failed
no AI access sources available for your account
```

**Honesty Decision:** Per our War-Room Gate-A rule, we selected **`No`** on Devpost's *"Did you use JetBrains IDEs with JetBrains Air"* question, committed zero synthetic gateway logs, and anchored the hackathon's JetBrains technology requirement strictly on verified local tooling that executed end-to-end.

## 4. Architectural Correction Logged During Stage 2 War-Room (`Flip #17`)

Installing and inspecting `air 3.3.0` locally corrected a critical misconception before writing code:
- **`air` CLI is JetBrains' AI Platform Gateway & Agent Manager** (`air login`, `air gateway`, `air agents`, `air policies`, `air plugins`) — it is **not** a git worktree wrapper.
- Isolated experiment branches use standard `git worktree`, while the verified JetBrains developer toolchain active in this repository consists of:
  1. **WebStorm `2026.3.2` (`build WS-263.9005.87`)** — `.idea/inspectionProfiles/Project_Default.xml`, 5 committed `.idea/runConfigurations/*.xml`, and headless static code inspection (`inspect.sh`) that caught 10 real CSS/TypeScript findings missed by `tsc` (resolved cleanly to 0 findings in `webstorm-inspection-report.json`).
  2. **JetBrains IntelliJ HTTP Client (`ijhttp 2026.3`, JBR OpenJDK `25.0.5.1`)** — `.idea/httpRequests/barrierdrop-contract.http` running 12 live production assertions against `https://barrierdrop.faizzz.web.id` (`ijhttp-prod-log.txt`).
  3. **`.junie/guidelines.md`** — repository-level architectural guardrails (GRID license rules, physics contract, strict CSP/Trusted Types, zero hardcoded stats).
  4. **JetBrains Air `3.3.0` CLI** — installed locally and detecting `antigravity`, `claude-code`, and `codex`; interactive OAuth Gate-A tested live and documented verbatim above (`no AI access sources available for your account`).
