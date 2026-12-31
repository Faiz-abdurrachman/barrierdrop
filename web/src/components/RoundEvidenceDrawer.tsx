import { useEffect, useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import type { KeyVodRound } from '../types/schema';
import { formatVodRefCopy } from '../lib/exportBrief';
import { playSfx } from '../lib/sfx';

interface RoundEvidenceDrawerProps {
  vod: KeyVodRound | null;
  onClose: () => void;
}

export function RoundEvidenceDrawer({ vod, onClose }: RoundEvidenceDrawerProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!vod) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [vod, onClose]);

  if (!vod) return null;

  const isRule1 = vod.rule_ref === 1;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatVodRefCopy(vod));
      playSfx('lock');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end justify-end bg-black/70 md:items-stretch"
      role="dialog"
      aria-modal="true"
      aria-label="Round evidence summary"
      onClick={onClose}
    >
      <aside
        className="flex max-h-[85vh] w-full flex-col overflow-y-auto rounded-t-3xl bg-[var(--alabaster)] text-[var(--ink-text)] shadow-2xl md:max-h-none md:w-[440px] md:rounded-l-3xl md:rounded-tr-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Obsidian Header Band */}
        <div className="flex items-start justify-between gap-3 bg-[var(--obsidian)] p-5 text-[var(--light-text)]">
          <div>
            <div className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[var(--mint)]">
              {vod.slot.replace(/_/g, ' ')}
            </div>
            <h3 className="font-display mt-1 text-2xl font-extrabold leading-tight text-[var(--light-text)]">
              Series {vod.series_id} · G{vod.game_number} · R{vod.round_number}
            </h3>
            <p className="mt-1 font-mono-num text-[11px] text-[var(--light-secondary)]">
              vs {vod.opponent_name} · {vod.match_date} · {vod.telemetry_hz}Hz · {vod.tournament}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              playSfx('click');
              onClose();
            }}
            aria-label="Close round drawer"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-dark-strong)] text-[var(--light-secondary)] transition-colors hover:border-[var(--mint)] hover:text-[var(--light-text)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Clean Warm Alabaster Body */}
        <div className="flex flex-1 flex-col p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`rounded-full px-3 py-1 font-mono-num text-xs font-bold ${
                isRule1
                  ? 'bg-[var(--c9-cyan-soft)] text-[var(--c9-cyan-dark)]'
                  : 'bg-[var(--signal-crimson-soft)] text-[var(--signal-crimson-dark)]'
              }`}
            >
              {vod.trigger_tag}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[var(--obsidian)] px-4 text-xs font-bold text-[var(--light-text)] transition-colors hover:bg-[var(--c9-cyan-dark)]"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-[var(--mint)]" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{copied ? 'Copied VOD Ref' : 'Copy VOD Ref'}</span>
            </button>
          </div>

          {/* 3-Cell Summary Strip */}
          <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-[var(--paper-card)] p-3.5 font-mono-num text-xs shadow-sm">
            <div>
              <div className="text-[10px] font-medium text-[var(--ink-muted)]">Clock Focus</div>
              <div className="mt-1 font-bold text-[var(--ink-text)]">{vod.clock_window_label}</div>
            </div>
            <div>
              <div className="text-[10px] font-medium text-[var(--ink-muted)]">Anchor Sector</div>
              <div className="mt-1 font-bold text-[var(--ink-text)]">{vod.anchor_sector}</div>
            </div>
            <div>
              <div className="text-[10px] font-medium text-[var(--ink-muted)]">Def Net Worth</div>
              <div className="mt-1 font-bold text-[var(--ink-text)]">{vod.def_networth_band}</div>
            </div>
          </div>

          {/* Observed Signal Callout */}
          <div className="mt-4 rounded-2xl border border-[var(--border-bone)] bg-[var(--paper-card)] p-4 shadow-sm">
            <div className="text-xs font-bold text-[var(--signal-crimson-dark)]">
              Observed Signal
            </div>
            <div className="font-display mt-1 text-xl font-extrabold text-[var(--ink-text)]">
              {vod.key_metric}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">{vod.why_inspect}</p>
          </div>

          {/* Additional Flat License-Safe Metadata */}
          <dl className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl border border-[var(--border-bone)] bg-[var(--paper-card)] p-3.5 shadow-sm">
              <dt className="text-[11px] font-medium text-[var(--ink-muted)]">Plant / Contact</dt>
              <dd className="mt-0.5 font-bold text-[var(--ink-text)]">{vod.plant_sector}</dd>
            </div>
            <div className="rounded-xl border border-[var(--border-bone)] bg-[var(--paper-card)] p-3.5 shadow-sm">
              <dt className="text-[11px] font-medium text-[var(--ink-muted)]">Round Winner</dt>
              <dd className="mt-0.5 font-bold uppercase text-[var(--ink-text)]">{vod.round_winner_side}</dd>
            </div>
            <div className="rounded-xl border border-[var(--border-bone)] bg-[var(--paper-card)] p-3.5 shadow-sm">
              <dt className="text-[11px] font-medium text-[var(--ink-muted)]">Sniper Carrier</dt>
              <dd className="mt-0.5 font-bold text-[var(--ink-text)]">{vod.sniper_role_summary}</dd>
            </div>
            <div className="rounded-xl border border-[var(--border-bone)] bg-[var(--paper-card)] p-3.5 shadow-sm">
              <dt className="text-[11px] font-medium text-[var(--ink-muted)]">Physics Class</dt>
              <dd className="mt-0.5 font-mono-num text-[11px] font-bold text-[var(--ink-text)]">
                {vod.highlight_physics_class}
              </dd>
            </div>
          </dl>

          <p className="mt-auto pt-5 text-[11px] leading-relaxed text-[var(--ink-muted)]">
            Summary VOD jump index without raw frame coordinates, exact clock timestamps, or event arrays, matching GRID LICENSE.md §4(b) anti-reconstruction rules.
          </p>
        </div>
      </aside>
    </div>
  );
}
