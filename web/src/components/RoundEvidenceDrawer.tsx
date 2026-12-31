import { useEffect, useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import type { KeyVodRound } from '../types/schema';
import { formatVodRefCopy } from '../lib/exportBrief';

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
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end justify-end bg-black/60 md:items-stretch"
      role="dialog"
      aria-modal="true"
      aria-label="Round evidence summary"
      onClick={onClose}
    >
      <aside
        className="flex max-h-[85vh] w-full flex-col overflow-y-auto border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 md:max-h-none md:w-[420px] md:border-l md:border-t-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
          <div>
            <div className="font-mono-num text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              {vod.slot.replace(/_/g, ' ')}
            </div>
            <h3 className="mt-1 font-mono-num text-lg font-bold text-[var(--text-primary)]">
              Series {vod.series_id} · G{vod.game_number} · R{vod.round_number}
            </h3>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              vs {vod.opponent_name} · {vod.match_date} · {vod.telemetry_hz}Hz · {vod.tournament}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close round drawer"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <span
            className={`rounded border px-2.5 py-1 font-mono-num text-xs font-medium ${
              isRule1
                ? 'border-[var(--accent-cyan)]/50 bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]'
                : 'border-[var(--accent-amber)]/50 bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]'
            }`}
          >
            {vod.trigger_tag}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--border-strong)] bg-[var(--bg-inset)] px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-cyan)]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[var(--accent-cyan)]" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied VOD Ref' : 'Copy VOD Ref'}</span>
          </button>
        </div>

        {/* 3-Cell Tactical Summary Strip */}
        <div className="mt-4 grid grid-cols-3 divide-x divide-[var(--border-hairline)] rounded border border-[var(--border-hairline)] bg-[var(--bg-inset)] font-mono-num text-xs">
          <div className="p-2.5">
            <div className="text-[10px] text-[var(--text-muted)]">Clock Focus</div>
            <div className="mt-1 font-semibold text-[var(--text-primary)]">{vod.clock_window_label}</div>
          </div>
          <div className="p-2.5">
            <div className="text-[10px] text-[var(--text-muted)]">Anchor Sector</div>
            <div className="mt-1 font-semibold text-[var(--text-primary)]">{vod.anchor_sector}</div>
          </div>
          <div className="p-2.5">
            <div className="text-[10px] text-[var(--text-muted)]">Def Net Worth</div>
            <div className="mt-1 font-semibold text-[var(--text-primary)]">{vod.def_networth_band}</div>
          </div>
        </div>

        {/* Hero Key Metric Callout */}
        <div
          className={`mt-4 rounded border border-[var(--border-hairline)] bg-[var(--bg-inset)] p-3.5 ${
            isRule1 ? 'border-l-2 border-l-[var(--accent-cyan)]' : 'border-l-2 border-l-[var(--accent-amber)]'
          }`}
        >
          <div className="font-mono-num text-[11px] uppercase text-[var(--text-muted)]">Observed Signal</div>
          <div className="mt-1 text-sm font-semibold text-[var(--text-primary)]">{vod.key_metric}</div>
          <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">{vod.why_inspect}</p>
        </div>

        {/* Additional Flat License-Safe Metadata */}
        <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-inset)] p-2.5">
            <dt className="font-mono-num text-[10px] text-[var(--text-muted)]">Plant / Contact</dt>
            <dd className="mt-0.5 font-medium text-[var(--text-primary)]">{vod.plant_sector}</dd>
          </div>
          <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-inset)] p-2.5">
            <dt className="font-mono-num text-[10px] text-[var(--text-muted)]">Round Winner</dt>
            <dd className="mt-0.5 font-medium uppercase text-[var(--text-primary)]">{vod.round_winner_side}</dd>
          </div>
          <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-inset)] p-2.5">
            <dt className="font-mono-num text-[10px] text-[var(--text-muted)]">Sniper Carrier</dt>
            <dd className="mt-0.5 font-medium text-[var(--text-primary)]">{vod.sniper_role_summary}</dd>
          </div>
          <div className="rounded border border-[var(--border-hairline)] bg-[var(--bg-inset)] p-2.5">
            <dt className="font-mono-num text-[10px] text-[var(--text-muted)]">Physics Class</dt>
            <dd className="mt-0.5 font-mono-num text-[11px] text-[var(--text-primary)]">
              {vod.highlight_physics_class}
            </dd>
          </div>
        </dl>

        <p className="mt-auto pt-5 text-[11px] leading-relaxed text-[var(--text-muted)]">
          Summary VOD jump index without raw frame coordinates, exact clock timestamps, or event arrays, matching GRID LICENSE.md §4(b) anti-reconstruction rules.
        </p>
      </aside>
    </div>
  );
}
