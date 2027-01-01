import { ArrowUp, ArrowUpRight, Volume2, VolumeX } from 'lucide-react';
import type { AuditMetricsData } from '../types/schema';
import { BarrierdropCrest } from './BarrierdropCrest';
import { playSfx } from '../lib/sfx';

export type AppRouteKey = 'home' | 'brief' | 'self-scout' | 'audit';

interface SiteFooterProps {
  currentRoute: AppRouteKey;
  audit: AuditMetricsData | null;
  sfxOn: boolean;
  onToggleSfx: () => void;
  onNavigate: (route: AppRouteKey) => void;
  onQuickJumpBrief: (opts: { teamId?: string; mapName?: string; rule?: 'all' | '1' | '2' | '3' }) => void;
  onQuickJumpSelfScout: (mapName?: string) => void;
  showProofStrip?: boolean;
}

export function SiteFooter({
  currentRoute,
  audit,
  sfxOn,
  onToggleSfx,
  onNavigate,
  onQuickJumpBrief,
  onQuickJumpSelfScout,
  showProofStrip = false,
}: SiteFooterProps) {
  const scrollToTop = () => {
    playSfx('click');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer
      className={`no-print bg-[var(--obsidian-deep)] pb-24 text-[var(--light-text)] md:pb-12 ${
        showProofStrip ? 'pt-4' : 'border-t border-[var(--border-dark)] pt-10 md:pt-12'
      }`}
    >
      <div className="mx-auto max-w-[1380px] px-4 md:px-8">
        {showProofStrip && (
          <div className="mb-10 grid grid-cols-2 gap-6 border-b border-[var(--border-dark)] pb-10 text-center md:grid-cols-4">
            <div>
              <div className="font-display text-4xl font-extrabold leading-none text-[var(--mint-brush)]">
                {audit ? audit.walkforward.expanding_folds : 717}
              </div>
              <div className="mt-1.5 text-xs font-semibold text-[var(--light-secondary)]">
                Zero-Leakage Folds
              </div>
            </div>
            <div>
              <div className="font-display text-4xl font-extrabold leading-none text-[var(--signal-crimson)]">
                {audit ? audit.killed_hypotheses.length : 5} KILLED
              </div>
              <div className="mt-1.5 text-xs font-semibold text-[var(--light-secondary)]">
                Falsified Hypotheses
              </div>
            </div>
            <div>
              <div className="font-display text-4xl font-extrabold leading-none text-[var(--light-text)]">
                0 / 12
              </div>
              <div className="mt-1.5 text-xs font-semibold text-[var(--light-secondary)]">
                WebStorm Findings / ijhttp
              </div>
            </div>
            <div>
              <div className="font-display text-4xl font-extrabold leading-none text-[var(--light-text)]">
                0 RAW
              </div>
              <div className="mt-1.5 text-xs font-semibold text-[var(--light-secondary)]">
                Strict CSP &amp; License
              </div>
            </div>
          </div>
        )}

        {/* Airy 3-Column Interactive Brand & Navigation Footer */}
        <div className="grid grid-cols-1 gap-8 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,1.15fr)] md:gap-10">
          {/* Column 1: Brand Identity + Live Audio & Back-to-Top Controls */}
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => {
                playSfx('tab');
                onNavigate('home');
              }}
              className="group inline-flex items-center gap-3 text-left"
            >
              <BarrierdropCrest className="h-9 w-9 shrink-0 transition-transform duration-150 group-hover:scale-105" />
              <div>
                <div className="font-epic text-lg font-extrabold uppercase tracking-[0.14em] text-[var(--light-text)]">
                  Barrierdrop
                </div>
                <div className="font-mono-num text-[10px] uppercase tracking-[0.14em] text-[var(--mint-brush)]">
                  VALORANT Match Prep
                </div>
              </div>
            </button>

            <p className="max-w-sm text-xs leading-relaxed text-[var(--light-secondary)]">
              One-page pre-match scouting briefs built from 1,983 pro games, 13 original 60cm maps, and explicit statistical refusal gates.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                data-bgm-toggle="true"
                onClick={onToggleSfx}
                className={`inline-flex min-h-[38px] items-center gap-2 rounded-full border px-3.5 font-mono-num text-[11px] font-semibold transition-colors ${
                  sfxOn
                    ? 'border-[var(--mint-brush)] bg-[var(--mint-brush)]/15 text-[var(--mint-brush)]'
                    : 'border-[var(--border-dark-strong)] bg-[var(--obsidian)] text-[var(--light-secondary)] hover:border-[var(--mint-brush)]/60 hover:text-[var(--light-text)]'
                }`}
              >
                {sfxOn ? (
                  <>
                    <span className="inline-flex h-3 items-end gap-0.5" aria-hidden="true">
                      <span className="eq-bar" />
                      <span className="eq-bar eq-bar-mid" />
                      <span className="eq-bar eq-bar-end" />
                    </span>
                    <span>Soundtrack On</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Play Soundtrack</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={scrollToTop}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--border-dark-strong)] bg-[var(--obsidian)] px-3.5 font-mono-num text-[11px] font-semibold text-[var(--light-secondary)] transition-colors hover:border-[var(--light-text)] hover:text-[var(--light-text)]"
              >
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Top</span>
              </button>
            </div>
          </div>

          {/* Column 2: Clean Route Navigation (Synced Across All Pages) */}
          <div>
            <div className="font-mono-num text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--light-muted)]">
              Workspace
            </div>
            <ul className="mt-3 space-y-1">
              {(
                [
                  ['home', 'Overview · Story'],
                  ['brief', '3-Rule Match Brief'],
                  ['self-scout', 'Cloud9 Self-Scout'],
                  ['audit', 'Audit & 717-Fold Proof'],
                ] as const
              ).map(([id, label]) => {
                const isActive = currentRoute === id;
                return (
                  <li key={id}>
                    <button
                      type="button"
                      data-active={isActive ? 'true' : 'false'}
                      onClick={() => {
                        playSfx('tab');
                        onNavigate(id);
                      }}
                      className={`nav-brush-link min-h-[36px] justify-start px-0 pr-3 text-xs font-semibold ${
                        isActive
                          ? 'text-[var(--mint-brush)]'
                          : 'text-[var(--light-secondary)] hover:text-[var(--light-text)]'
                      }`}
                    >
                      {label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Column 3: Interactive Quick Scenarios & External Links */}
          <div>
            <div className="font-mono-num text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--light-muted)]">
              Quick Scenarios &amp; Source
            </div>
            <ul className="mt-3 space-y-1 text-xs font-semibold text-[var(--light-secondary)]">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    onQuickJumpBrief({ teamId: '52324', mapName: 'haven', rule: 'all' });
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1.5 transition-colors hover:text-[var(--mint-brush)]"
                >
                  <span>FlyQuest Red · Haven (5Hz)</span>
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    onQuickJumpSelfScout('haven');
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1.5 transition-colors hover:text-[var(--mint-brush)]"
                >
                  <span>Cloud9 GC · Haven Self-Tell</span>
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    playSfx('refused');
                    onQuickJumpSelfScout('summit');
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1.5 transition-colors hover:text-[#ff8f96]"
                >
                  <span>Summit Refusal Gate (3g)</span>
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
                </button>
              </li>
              <li className="flex flex-wrap items-center gap-4 pt-1">
                <a
                  href="https://github.com/Faiz-abdurrachman/barrierdrop"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[36px] items-center gap-1 text-[var(--light-muted)] transition-colors hover:text-[var(--mint-brush)]"
                >
                  <span>GitHub (MIT)</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <a
                  href="https://github.com/Faiz-abdurrachman/barrierdrop/blob/main/AI_SHOWCASE.md"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[36px] items-center gap-1 text-[var(--light-muted)] transition-colors hover:text-[var(--mint-brush)]"
                >
                  <span>AI Showcase</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Clean Attribution Bar */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-dark)] pt-5 text-[11px] leading-relaxed text-[var(--light-muted)]">
          <p className="max-w-3xl">
            Built with WebStorm 2026.3.2 &amp; JetBrains HTTP Client for the Cloud9 × JetBrains Sky&apos;s The Limit Hackathon 2026. Derived aggregates from official GRID Esports VDP starter feeds (zero raw feeds redistributed). Not endorsed by Riot Games, Cloud9 Esports, JetBrains, or GRID Esports.
          </p>
          <span className="inline-flex items-center gap-1.5 font-mono-num text-[10px] text-[var(--light-secondary)]">
            <Volume2 className="h-3 w-3 text-[var(--mint-brush)]" aria-hidden="true" />
            <span>Audio: Royalty-Free</span>
          </span>
        </div>
      </div>
    </footer>
  );
}
