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
        className="flex max-h-[85vh] w-full flex-col overflow-y-auto border-t-2 border-[var(--signal-crimson)] bg-[var(--bone-paper)] text-[var(--ink-text)] md:max-h-none md:w-[440px] md:border-l-2 md:border-t-0"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Tactical Navy Header Band */}
        <div className="flex items-start justify-between gap-3 bg-[var(--ink-navy)] p-5 text-[var(--light-text)]">
          <div>
            <div className="font-mono-num text-[11px] font-bold uppercase tracking-wider text-[var(--c9-cyan)]">
              {vod.slot.replace(/_/g, ' ')}
            </div>
            <h3 className="font-display mt-1 text-3xl font-extrabold uppercase leading-none text-[var(--light-text)]">
              Series {vod.series_id} · G{vod.game_number} · R{vod.round_number}
            </h3>
            <p className="mt-1.5 font-mono-num text-[11px] text-[var(--light-secondary)]">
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
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-[var(--border-dark-strong)] text-[var(--light-secondary)] hover:border-[var(--signal-crimson)] hover:text-[var(--light-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Warm Bone Paper Dossier Body */}
        <div className="flex flex-1 flex-col p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`border px-2.5 py-1 font-mono-num text-xs font-bold ${
                isRule1
                  ? 'border-[var(--c9-cyan-dark)] bg-[var(--c9-cyan-soft)] text-[var(--c9-cyan-dark)]'
                  : 'border-[var(--signal-crimson)] bg-[var(--signal-crimson-soft)] text-[var(--signal-crimson-dark)]'
              }`}
            >
              {vod.trigger_tag}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="chamfer-sm inline-flex min-h-[44px] items-center gap-1.5 bg-[var(--ink-navy)] px-4 font-mono-num text-xs font-bold uppercase tracking-wider text-[var(--bone-paper)] hover:bg-[var(--signal-crimson)]"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[var(--c9-cyan)]" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied VOD Ref' : 'Copy VOD Ref'}</span>
            </button>
          </div>

          {/* 3-Cell Tactical Summary Strip */}
          <div className="mt-4 grid grid-cols-3 divide-x divide-[var(--border-bone)] border border-[var(--border-bone)] bg-[var(--bone-card)] font-mono-num text-xs">
            <div className="p-3">
              <div className="text-[10px] uppercase text-[var(--ink-muted)]">Clock Focus</div>
              <div className="mt-1 font-bold text-[var(--ink-text)]">{vod.clock_window_label}</div>
            </div>
            <div className="p-3">
              <div className="text-[10px] uppercase text-[var(--ink-muted)]">Anchor Sector</div>
              <div className="mt-1 font-bold text-[var(--ink-text)]">{vod.anchor_sector}</div>
            </div>
            <div className="p-3">
              <div className="text-[10px] uppercase text-[var(--ink-muted)]">Def Net Worth</div>
              <div className="mt-1 font-bold text-[var(--ink-text)]">{vod.def_networth_band}</div>
            </div>
          </div>

          {/* Observed Signal Callout */}
          <div className="mt-4 border-2 border-[var(--ink-navy)] bg-[var(--bone-card)] p-4">
            <div className="font-mono-num text-[11px] font-bold uppercase tracking-wider text-[var(--signal-crimson-dark)]">
              Observed Signal
            </div>
            <div className="font-display mt-1 text-2xl font-extrabold uppercase text-[var(--ink-text)]">
              {vod.key_metric}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">{vod.why_inspect}</p>
          </div>

          {/* Additional Flat License-Safe Metadata */}
          <dl className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
            <div className="border border-[var(--border-bone)] bg-[var(--bone-card)] p-3">
              <dt className="font-mono-num text-[10px] uppercase text-[var(--ink-muted)]">Plant / Contact</dt>
              <dd className="mt-0.5 font-bold text-[var(--ink-text)]">{vod.plant_sector}</dd>
            </div>
            <div className="border border-[var(--border-bone)] bg-[var(--bone-card)] p-3">
              <dt className="font-mono-num text-[10px] uppercase text-[var(--ink-muted)]">Round Winner</dt>
              <dd className="mt-0.5 font-bold uppercase text-[var(--ink-text)]">{vod.round_winner_side}</dd>
            </div>
            <div className="border border-[var(--border-bone)] bg-[var(--bone-card)] p-3">
              <dt className="font-mono-num text-[10px] uppercase text-[var(--ink-muted)]">Sniper Carrier</dt>
              <dd className="mt-0.5 font-bold text-[var(--ink-text)]">{vod.sniper_role_summary}</dd>
            </div>
            <div className="border border-[var(--border-bone)] bg-[var(--bone-card)] p-3">
              <dt className="font-mono-num text-[10px] uppercase text-[var(--ink-muted)]">Physics Class</dt>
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
