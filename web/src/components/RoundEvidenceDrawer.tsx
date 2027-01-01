import { useEffect, useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import type { KeyVodRound } from '../types/schema';
import { formatVodRefCopy } from '../lib/exportBrief';
import { formatCredBand } from '../lib/valorant';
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
  const credBand = formatCredBand(vod.def_networth_band);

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
      className="no-print fixed inset-0 z-50 flex items-end justify-end bg-black/75 backdrop-blur-xs md:items-stretch"
      role="dialog"
      aria-modal="true"
      aria-label="Round evidence summary"
      onClick={onClose}
    >
      <aside
        className="dossier-shell flex max-h-[86vh] w-full flex-col overflow-y-auto rounded-t-3xl text-[var(--light-text)] shadow-2xl md:max-h-none md:w-[450px] md:rounded-l-3xl md:rounded-tr-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cohesive Obsidian-Mist Drawer Header */}
        <div className="obsidian-mist-band flex items-start justify-between gap-3 border-b border-[var(--border-dark)] p-5 text-[var(--light-text)]">
          <div>
            <div className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[var(--mint-brush)]">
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
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-dark-strong)] text-[var(--light-secondary)] transition-colors hover:border-[var(--mint-brush)] hover:text-[var(--light-text)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Calm Obsidian-Teal Tactical Dossier Body */}
        <div className="flex flex-1 flex-col p-5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <span
              className={`rounded-full border px-3 py-1 font-mono-num text-xs font-bold ${
                isRule1
                  ? 'border-[var(--mint-brush)]/40 bg-[var(--mint-brush)]/12 text-[var(--mint-brush)]'
                  : 'border-[var(--signal-crimson)]/45 bg-[var(--signal-crimson)]/14 text-[#ff9ca1]'
              }`}
            >
              {vod.trigger_tag}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="brush-chip-mint inline-flex min-h-[40px] items-center gap-1.5 px-4 font-epic text-[11px] font-extrabold uppercase tracking-[0.08em]"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{copied ? 'Copied VOD Ref' : 'Copy VOD Ref'}</span>
            </button>
          </div>

          {/* 3-Cell Telemetry Summary Strip */}
          <div className="dossier-card-slate mt-5 grid grid-cols-3 gap-2.5 rounded-2xl p-4 font-mono-num text-xs">
            <div>
              <div className="text-[10px] font-medium text-[var(--light-muted)]">Clock Focus</div>
              <div className="mt-1 font-bold text-[var(--light-text)]">{vod.clock_window_label}</div>
            </div>
            <div>
              <div className="text-[10px] font-medium text-[var(--light-muted)]">Anchor Sector</div>
              <div className="mt-1 font-bold text-[var(--light-text)]">{vod.anchor_sector}</div>
            </div>
            <div>
              <div className="text-[10px] font-medium text-[var(--light-muted)]">Def Bank</div>
              <div className="mt-1 font-bold text-[var(--mint-brush)]">{credBand.shortCred}</div>
            </div>
          </div>

          {/* Observed Signal Callout */}
          <div className={`${isRule1 ? 'dossier-card-emerald' : 'dossier-card-crimson'} mt-4 rounded-2xl p-4`}>
            <div className={`text-xs font-bold ${isRule1 ? 'text-[var(--mint-brush)]' : 'text-[#ff8f96]'}`}>
              Observed Signal
            </div>
            <div className="font-display mt-1.5 text-xl font-extrabold text-[var(--light-text)]">
              {vod.key_metric}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[var(--light-secondary)]">{vod.why_inspect}</p>
          </div>

          {/* Additional Flat License-Safe Metadata */}
          <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <div className="dossier-card-slate rounded-xl p-3.5">
              <dt className="text-[11px] font-medium text-[var(--light-muted)]">Plant / Contact</dt>
              <dd className="mt-1 font-bold text-[var(--light-text)]">{vod.plant_sector}</dd>
            </div>
            <div className="dossier-card-slate rounded-xl p-3.5">
              <dt className="text-[11px] font-medium text-[var(--light-muted)]">Round Winner</dt>
              <dd className="mt-1 font-bold uppercase text-[var(--light-text)]">{vod.round_winner_side}</dd>
            </div>
            <div className="dossier-card-slate rounded-xl p-3.5">
              <dt className="text-[11px] font-medium text-[var(--light-muted)]">Sniper Carrier</dt>
              <dd className="mt-1 font-bold text-[var(--light-text)]">{vod.sniper_role_summary}</dd>
            </div>
            <div className="dossier-card-slate rounded-xl p-3.5">
              <dt className="text-[11px] font-medium text-[var(--light-muted)]">Physics Class</dt>
              <dd className="mt-1 font-mono-num text-[11px] font-bold text-[var(--mint-brush)]">
                {vod.highlight_physics_class}
              </dd>
            </div>
          </dl>

          <p className="mt-auto pt-5 text-[11px] leading-relaxed text-[var(--light-muted)]">
            Summary VOD jump index without raw frame coordinates, exact clock timestamps, or event arrays, matching GRID LICENSE.md §4(b) anti-reconstruction rules.
          </p>
        </div>
      </aside>
    </div>
  );
}
