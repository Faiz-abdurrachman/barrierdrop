import { useState } from 'react';
import { CheckCircle2, FileWarning, ShieldCheck } from 'lucide-react';
import type { AuditMetricsData, LeaguePrecedentData } from '../types/schema';
import { playSfx } from '../lib/sfx';
import { formatAbility, formatAgentName } from '../lib/valorant';

interface AuditEvidenceTabProps {
  audit: AuditMetricsData;
  precedent: LeaguePrecedentData;
}

type AuditSubTab = 'physics' | 'hygiene' | 'walkforward' | 'killed';

export function AuditEvidenceTab({ audit, precedent }: AuditEvidenceTabProps) {
  const [subTab, setSubTab] = useState<AuditSubTab>('physics');

  const wf = audit.walkforward;
  const exp = wf.expanding_717;
  const hold = wf.holdout_2026_02_28;
  const igf = audit.hygiene.in_grid_false_audit;

  return (
    <div className="space-y-5">
      {/* COHESIVE OBSIDIAN-MIST AUDIT LAB HEADER & PAINTED BRUSH 4-TAB BAR */}
      <div className="obsidian-mist-band rounded-3xl border border-[var(--border-dark-strong)] p-5 shadow-xl md:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-epic text-2xl font-extrabold uppercase tracking-[0.05em] text-[var(--light-text)] md:text-3xl">
              Physics Contract, Hygiene &amp; {wf.expanding_folds}-Fold Validation
            </h1>
            <p className="mt-1 text-xs text-[var(--light-secondary)]">
              Every rule, walk-forward fold, and disproven hypothesis verified directly from official GRID feeds.
            </p>
          </div>
          <div className="rounded-full border border-[var(--mint-brush)]/35 bg-[var(--obsidian-deep)] px-3.5 py-1.5 font-mono-num text-[11px] text-[var(--mint-brush)]">
            {audit.corpus.raw_val_series} raw → {audit.corpus.valid_series_processed} valid series ·{' '}
            {audit.corpus.valid_finished_games.toLocaleString()}g · {audit.corpus.valid_rounds_parsed.toLocaleString()} rounds
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Audit evidence sections"
          className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border-dark)] pt-3"
        >
          {(
            [
              ['physics', 'Physics Contract'],
              ['hygiene', 'Telemetry Hygiene'],
              ['walkforward', `${wf.expanding_folds}-Fold Walk-Forward`],
              ['killed', 'Killed Hypotheses & License'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={subTab === id}
              data-active={subTab === id ? 'true' : 'false'}
              data-tone={id === 'killed' ? 'crimson' : 'mint'}
              onClick={() => {
                playSfx('click');
                setSubTab(id);
              }}
              className={`nav-brush-link text-xs font-bold ${
                subTab === id
                  ? 'text-[var(--light-text)]'
                  : 'text-[var(--light-secondary)] hover:text-[var(--light-text)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* WEATHERED PARCHMENT AUDIT REPORT BODY */}
      <div className="parchment-surface rounded-3xl border border-[var(--border-bone-strong)] p-5 text-[var(--ink-text)] shadow-xl md:p-7">
        {/* SUB-TAB 1: 4-CLASS PHYSICS HONESTY CONTRACT */}
        {subTab === 'physics' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3.5 md:grid-cols-4">
              <div className="rounded-2xl border border-[var(--border-bone)] bg-[var(--paper-card)] p-4 shadow-sm">
                <div className="text-xs font-semibold text-[var(--ink-muted)]">5Hz Class-A Hits</div>
                <div className="font-display mt-1.5 text-3xl font-extrabold leading-none text-[var(--ink-text)]">
                  {audit.physics.total_verified_class_a_hits.toLocaleString()}
                </div>
              </div>
              <div className="rounded-2xl border border-[var(--border-bone)] bg-[var(--paper-card)] p-4 shadow-sm">
                <div className="text-xs font-semibold text-[var(--ink-muted)]">Weighted Aim Angle</div>
                <div className="font-display mt-1.5 text-3xl font-extrabold leading-none text-[var(--c9-cyan-dark)]">
                  {audit.physics.weighted_med_angle_deg}°
                </div>
              </div>
              <div className="rounded-2xl border border-[var(--border-bone)] bg-[var(--paper-card)] p-4 shadow-sm">
                <div className="text-xs font-semibold text-[var(--ink-muted)]">5-Fold GroupKFold MAE</div>
                <div className="font-display mt-1.5 text-3xl font-extrabold leading-none text-[var(--signal-crimson-dark)]">
                  ±{audit.physics.weighted_cv_mae_m}m
                </div>
              </div>
              <div className="rounded-2xl border border-[var(--border-bone)] bg-[var(--paper-card)] p-4 shadow-sm">
                <div className="text-xs font-semibold text-[var(--ink-muted)]">Harbor high-tide</div>
                <div className="mt-2 font-mono-num text-xs font-bold text-[var(--ink-text)]">
                  {audit.physics.high_tide_ray_verification.class} (
                  {audit.physics.high_tide_ray_verification.med_speed_cm_s} cm/s)
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-bone)] bg-[var(--paper-card)] p-5 shadow-sm">
              <h3 className="text-sm font-bold text-[var(--c9-cyan-dark)]">
                Class A — Verified Ballistic Aim Corridors (5-Fold Series-Grouped CV)
              </h3>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left font-mono-num text-xs">
                  <thead>
                    <tr className="border-b-2 border-[var(--ink-navy)] text-[11px] uppercase text-[var(--ink-muted)]">
                      <th className="py-2 pr-3">Ability</th>
                      <th className="py-2 pr-3">Agent</th>
                      <th className="py-2 pr-3 text-right">Matched Hits</th>
                      <th className="py-2 pr-3 text-right">Med Cos</th>
                      <th className="py-2 pr-3 text-right">Med Angle</th>
                      <th className="py-2 pr-3 text-right">P25-P75 (m)</th>
                      <th className="py-2 pr-3 text-right">5-Fold CV MAE</th>
                      <th className="py-2 text-right">Band Hit %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-bone)] text-[var(--ink-secondary)]">
                    {audit.physics.class_a_table.map((row) => (
                      <tr key={row.ability} className="hover:bg-[var(--bone-inset)]/60">
                        <td className="py-2 pr-3 font-bold text-[var(--ink-text)]">
                          {formatAbility(row.ability).name}
                        </td>
                        <td className="py-2 pr-3">{formatAgentName(row.agent)}</td>
                        <td className="py-2 pr-3 text-right">{row.n_matched.toLocaleString()}</td>
                        <td className="py-2 pr-3 text-right font-semibold text-[var(--c9-cyan-dark)]">
                          {row.med_cos.toFixed(4)}
                        </td>
                        <td className="py-2 pr-3 text-right">{row.med_angle_deg}°</td>
                        <td className="py-2 pr-3 text-right">
                          {row.p25_m}-{row.p75_m}m
                        </td>
                        <td className="py-2 pr-3 text-right font-bold text-[var(--signal-crimson-dark)]">
                          ±{row.cv_mae_m}m
                        </td>
                        <td className="py-2 text-right font-semibold text-[var(--ink-text)]">
                          {row.cv_band_containment_pct}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--signal-crimson)]/40 bg-[var(--paper-card)] p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[var(--signal-crimson-dark)]">
                  Class D — Overlay-Decoupled Abilities Explicitly Refused (Landing Zones Withheld)
                </h3>
                <span className="rounded-full border border-[var(--signal-crimson)]/40 bg-[var(--signal-crimson)]/10 px-3 py-1 font-mono-num text-[10px] font-bold uppercase text-[var(--signal-crimson-dark)]">
                  ZERO FAKE LANDINGS
                </span>
              </div>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left font-mono-num text-xs">
                  <thead>
                    <tr className="border-b-2 border-[var(--signal-crimson)] text-[11px] uppercase text-[var(--ink-muted)]">
                      <th className="py-2 pr-3">Ability</th>
                      <th className="py-2 pr-3">Agent</th>
                      <th className="py-2 pr-3 text-right">Casts</th>
                      <th className="py-2 pr-3 text-right">Med Speed</th>
                      <th className="py-2 pr-3 text-right">Zero-Speed %</th>
                      <th className="py-2">Physical Refusal Rationale</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-bone)] text-[var(--ink-secondary)]">
                    {audit.physics.class_d_refused_table.slice(0, 8).map((row) => (
                      <tr key={row.ability} className="hover:bg-[var(--bone-inset)]/60">
                        <td className="py-2 pr-3 font-bold text-[var(--ink-text)]">
                          {formatAbility(row.ability).name}
                        </td>
                        <td className="py-2 pr-3">{formatAgentName(row.agent)}</td>
                        <td className="py-2 pr-3 text-right">{row.total_casts.toLocaleString()}</td>
                        <td className="py-2 pr-3 text-right">{row.med_speed_cm_s} cm/s</td>
                        <td className="py-2 pr-3 text-right">{row.zero_speed_pct}%</td>
                        <td className="py-2 font-sans text-xs text-[var(--ink-muted)]">{row.refusal_note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 2: TELEMETRY HYGIENE & CAD VERIFICATION */}
        {subTab === 'hygiene' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3.5 md:grid-cols-4">
              <div className="rounded-2xl border border-[var(--border-bone)] bg-[var(--paper-card)] p-4 shadow-sm">
                <div className="text-xs font-semibold text-[var(--ink-muted)]">
                  Raw -&gt; Valid Series
                </div>
                <div className="font-display mt-1.5 text-3xl font-extrabold leading-none text-[var(--ink-text)]">
                  {audit.corpus.raw_val_series} → {audit.corpus.valid_series_processed}
                </div>
                <div className="mt-1 font-mono-num text-[11px] text-[var(--ink-muted)]">
                  {audit.corpus.excluded_invalid_series} invalid excluded
                </div>
              </div>
              <div className="rounded-2xl border border-[var(--border-bone)] bg-[var(--paper-card)] p-4 shadow-sm">
                <div className="text-xs font-semibold text-[var(--ink-muted)]">
                  Valid Games / Rounds
                </div>
                <div className="font-display mt-1.5 text-3xl font-extrabold leading-none text-[var(--c9-cyan-dark)]">
                  {audit.corpus.valid_finished_games.toLocaleString()}g /{' '}
                  {audit.corpus.valid_rounds_parsed.toLocaleString()}
                </div>
              </div>
              <div className="rounded-2xl border border-[var(--border-bone)] bg-[var(--paper-card)] p-4 shadow-sm">
                <div className="text-xs font-semibold text-[var(--ink-muted)]">
                  Cadence Separation
                </div>
                <div className="font-display mt-1.5 text-3xl font-extrabold leading-none text-[var(--ink-text)]">
                  {audit.corpus.series_5hz} (5Hz) / {audit.corpus.series_1hz} (1Hz)
                </div>
              </div>
              <div className="rounded-2xl border border-[var(--border-bone)] bg-[var(--paper-card)] p-4 shadow-sm">
                <div className="text-xs font-semibold text-[var(--ink-muted)]">
                  in_grid:false Scrubbed
                </div>
                <div className="font-display mt-1.5 text-3xl font-extrabold leading-none text-[var(--signal-crimson-dark)]">
                  {igf.scrubbed_inter_round_reset.toLocaleString()}
                </div>
                <div className="mt-1 font-mono-num text-[11px] text-[var(--ink-muted)]">
                  Kept buy-phase: {igf.kept_active_freezetime_anchor} ({igf.kept_pct}%)
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-[var(--border-bone)] bg-[var(--paper-card)] p-5 text-xs shadow-sm">
                <h3 className="text-sm font-bold text-[var(--ink-text)]">
                  8-Guard Hygiene Ledger
                </h3>
                <dl className="mt-3 space-y-2 font-mono-num">
                  <div className="flex justify-between border-b border-[var(--border-bone)] pb-1.5">
                    <dt className="text-[var(--ink-muted)]">Dual-session splits (grid-started-feed)</dt>
                    <dd className="font-bold text-[var(--ink-text)]">{audit.hygiene.dual_session_splits}</dd>
                  </div>
                  <div className="flex justify-between border-b border-[var(--border-bone)] pb-1.5">
                    <dt className="text-[var(--ink-muted)]">Rolled-back games purged</dt>
                    <dd className="font-bold text-[var(--ink-text)]">{audit.hygiene.rolled_back_games}</dd>
                  </div>
                  <div className="flex justify-between border-b border-[var(--border-bone)] pb-1.5">
                    <dt className="text-[var(--ink-muted)]">Merged-game map anomalies isolated</dt>
                    <dd className="font-bold text-[var(--ink-text)]">{audit.hygiene.merged_game_anomalies}</dd>
                  </div>
                  <div className="flex justify-between border-b border-[var(--border-bone)] pb-1.5">
                    <dt className="text-[var(--ink-muted)]">Null supplement abilities recovered</dt>
                    <dd className="font-bold text-[var(--ink-text)]">{audit.hygiene.null_ability_recovered}</dd>
                  </div>
                  <div className="flex justify-between border-b border-[var(--border-bone)] pb-1.5">
                    <dt className="text-[var(--ink-muted)]">gap_exceeded snapped (nearest frame)</dt>
                    <dd className="font-bold text-[var(--ink-text)]">
                      {audit.hygiene.gap_exceeded_snapped.toLocaleString()}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[var(--ink-muted)]">gap_exceeded rejected (&gt;500/1200ms)</dt>
                    <dd className="font-bold text-[var(--signal-crimson-dark)]">
                      {audit.hygiene.gap_exceeded_rejected.toLocaleString()}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-2xl border border-[var(--border-bone)] bg-[var(--paper-card)] p-5 text-xs shadow-sm">
                <h3 className="text-sm font-bold text-[var(--ink-text)]">
                  13-Map valorant-api CAD Verification
                </h3>
                <div className="mt-3 max-h-60 overflow-y-auto">
                  <table className="w-full border-collapse font-mono-num text-[11px]">
                    <thead>
                      <tr className="border-b-2 border-[var(--ink-navy)] text-[var(--ink-muted)]">
                        <th className="py-1.5 text-left">Map</th>
                        <th className="py-1.5 text-right">Games</th>
                        <th className="py-1.5 text-right">Mode</th>
                        <th className="py-1.5 text-right">Max Anchor Drift</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-bone)] text-[var(--ink-secondary)]">
                      {audit.cad_verification.map((c) => (
                        <tr key={c.map_name}>
                          <td className="py-1.5 font-bold uppercase text-[var(--ink-text)]">{c.map_name}</td>
                          <td className="py-1.5 text-right">{c.valid_games}</td>
                          <td className="py-1.5 text-right">
                            <span
                              className={
                                c.observed_only
                                  ? 'font-bold text-[var(--signal-crimson-dark)]'
                                  : 'text-[var(--c9-cyan-dark)]'
                              }
                            >
                              {c.observed_only ? 'OBSERVED_ONLY' : '60CM_MANHATTAN'}
                            </span>
                          </td>
                          <td className="py-1.5 text-right font-semibold text-[var(--ink-text)]">
                            {c.max_centroid_error_m.toFixed(2)}m
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 3: 717-FOLD EXPANDING WALK-FORWARD + 2026-02-28 HOLDOUT */}
        {subTab === 'walkforward' && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-[var(--c9-cyan-dark)]/25 bg-[var(--paper-card)] px-5 py-4 text-xs text-[var(--ink-secondary)] shadow-sm">
              <div className="font-mono-num font-bold uppercase text-[var(--c9-cyan-dark)]">
                {wf.expanding_folds} Chronological Folds · {wf.holdout_cutoff_date} Future Holdout ({wf.holdout_train_series} train → {wf.holdout_test_series} test)
              </div>
              <p className="mt-1.5 leading-relaxed">
                Priors are trained strictly on earlier matches across {wf.expanding_folds} expanding chronological series folds (after {wf.burn_in_series}-series burn-in) and evaluated on {wf.holdout_test_series} unseen 2026 series after {wf.holdout_cutoff_date}.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Task A */}
              <div className="rounded-2xl border border-[var(--border-bone)] bg-[var(--paper-card)] p-5 text-xs shadow-sm">
                <h3 className="text-sm font-bold text-[var(--c9-cyan-dark)]">
                  Task A — Sentinel Anchor Persistence (Dirichlet-Multinomial)
                </h3>
                <dl className="mt-3 space-y-2 font-mono-num">
                  <div className="flex justify-between border-b border-[var(--border-bone)] pb-1.5">
                    <dt className="text-[var(--ink-muted)]">Expanding Model Brier (n={exp.task_a_sentinel_overall.n_rounds})</dt>
                    <dd className="font-bold text-[var(--ink-text)]">{exp.task_a_sentinel_overall.brier_model}</dd>
                  </div>
                  <div className="flex justify-between border-b border-[var(--border-bone)] pb-1.5">
                    <dt className="text-[var(--ink-muted)]">League-Prior Baseline Brier</dt>
                    <dd className="text-[var(--ink-secondary)]">{exp.task_a_sentinel_overall.brier_league_prior}</dd>
                  </div>
                  <div className="flex justify-between border-b border-[var(--border-bone)] pb-1.5">
                    <dt className="text-[var(--ink-muted)]">Top-1 Accuracy vs Uniform</dt>
                    <dd className="font-bold text-[var(--c9-cyan-dark)]">
                      {exp.task_a_sentinel_overall.top1_acc_pct}% vs {exp.task_a_sentinel_overall.uniform_acc_pct}%
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[var(--ink-muted)]">{wf.holdout_cutoff_date} Holdout Top-1</dt>
                    <dd className="font-bold text-[var(--ink-text)]">
                      {hold.task_a_sentinel.top1_acc_pct}% (Brier {hold.task_a_sentinel.brier_model})
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 border-t border-[var(--border-bone)] pt-3">
                  <div className="font-mono-num text-[10px] font-bold uppercase text-[var(--ink-muted)]">
                    Stratified by Prior Team Games (Empirically Grounds LOW vs HIGH FILM)
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-2 font-mono-num text-[11px]">
                    {Object.entries(exp.task_a_by_prior_games).map(([bucket, m]) => (
                      <div key={bucket} className="rounded-xl border border-[var(--border-bone)] bg-[var(--bone-inset)] p-3">
                        <div className="text-[var(--ink-muted)]">Prior {bucket}g</div>
                        <div className="font-display mt-0.5 text-2xl font-extrabold leading-none text-[var(--ink-text)]">
                          {m.top1_acc_pct ?? 0}%
                        </div>
                        <div className="mt-0.5 text-[10px] text-[var(--ink-muted)]">BS {m.brier_model ?? 0}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Task B & Task C */}
              <div className="space-y-4">
                <div className="rounded-2xl border border-[var(--border-bone)] bg-[var(--paper-card)] p-5 text-xs shadow-sm">
                  <h3 className="text-sm font-bold text-[var(--signal-crimson-dark)]">
                    Task B — Operator Buy-Trigger Calibration (Auto-Gated ECE &lt;= 0.03)
                  </h3>
                  <dl className="mt-3 space-y-2 font-mono-num">
                    <div className="flex justify-between border-b border-[var(--border-bone)] pb-1.5">
                      <dt className="text-[var(--ink-muted)]">Active Calibrated Model</dt>
                      <dd className="font-bold text-[var(--c9-cyan-dark)]">
                        {exp.task_b_op_overall.active_production_model} (ECE {exp.task_b_op_overall.ece_10bin_beta_binomial})
                      </dd>
                    </div>
                    <div className="flex justify-between border-b border-[var(--border-bone)] pb-1.5">
                      <dt className="text-[var(--ink-muted)]">Beta-Binomial vs League NW Brier</dt>
                      <dd className="font-bold text-[var(--ink-text)]">
                        {exp.task_b_op_overall.brier_beta_binomial} vs {exp.task_b_op_overall.brier_league_networth}
                      </dd>
                    </div>
                    <div className="flex justify-between border-b border-[var(--border-bone)] pb-1.5">
                      <dt className="text-[var(--ink-muted)]">L2 Logistic Benchmark (Auto-Gated)</dt>
                      <dd className="text-[var(--ink-secondary)]">
                        BS {exp.task_b_op_overall.brier_logistic} · AUC {exp.task_b_op_overall.roc_auc_logistic} · ECE {exp.task_b_op_overall.ece_10bin_logistic} (&gt;0.03)
                      </dd>
                    </div>
                    <div className="flex justify-between border-b border-[var(--border-bone)] pb-1.5">
                      <dt className="text-[var(--ink-muted)]">Brier Skill Score (vs Clim / vs NW)</dt>
                      <dd className="font-bold text-[var(--ink-text)]">
                        +{exp.task_b_op_overall.bss_vs_climatology} / +{exp.task_b_op_overall.bss_vs_league_networth}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[var(--ink-muted)]">{wf.holdout_cutoff_date} Holdout ({hold.task_b_op.active_production_model})</dt>
                      <dd className="text-[var(--ink-secondary)]">
                        AUC {hold.task_b_op.roc_auc_logistic} · Log ECE {hold.task_b_op.ece_10bin_logistic}
                      </dd>
                    </div>
                  </dl>
                  <p className="mt-3 border-t border-[var(--border-bone)] pt-2 text-[11px] leading-relaxed text-[var(--ink-muted)]">
                    The automated ECE &lt;= 0.03 kill-switch caught linear-logit tail overconfidence (0.0358 as Op rate plateaus at 58.1% above $35k) and promoted Beta-Binomial NetWorth (ECE 0.0187) without post-hoc holdout peeking.
                  </p>
                </div>

                <div className="rounded-2xl border border-[var(--border-bone)] bg-[var(--paper-card)] p-5 text-xs shadow-sm">
                  <h3 className="text-sm font-bold text-[var(--ink-text)]">
                    Task C — 5Hz Corridor Causal [P25..P75] Containment
                  </h3>
                  <dl className="mt-3 space-y-2 font-mono-num">
                    <div className="flex justify-between border-b border-[var(--border-bone)] pb-1.5">
                      <dt className="text-[var(--ink-muted)]">Evaluated 5Hz Hits</dt>
                      <dd className="font-bold text-[var(--ink-text)]">
                        {exp.task_c_corridor_5hz.n_hits_evaluated.toLocaleString()}
                      </dd>
                    </div>
                    <div className="flex justify-between border-b border-[var(--border-bone)] pb-1.5">
                      <dt className="text-[var(--ink-muted)]">Out-of-Sample Angle / MAE</dt>
                      <dd className="font-bold text-[var(--ink-text)]">
                        {exp.task_c_corridor_5hz.med_angle_deg}° / ±{exp.task_c_corridor_5hz.mae_m}m
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[var(--ink-muted)]">[P25..P75] Containment (Nominal 50%)</dt>
                      <dd className="font-bold text-[var(--c9-cyan-dark)]">
                        {exp.task_c_corridor_5hz.p25_p75_containment_pct}%
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 4: KILLED HYPOTHESES & GRID LICENSE COMPLIANCE */}
        {subTab === 'killed' && (
          <div className="space-y-5">
            <div>
              <h3 className="text-sm font-bold text-[var(--signal-crimson-dark)]">
                Empirical Falsification Ledger (Hypotheses Killed Before Shipping)
              </h3>
              <div className="mt-3 space-y-3">
                {audit.killed_hypotheses.map((kh) => (
                  <div
                    key={kh.id}
                    className="rounded-2xl border border-[var(--signal-crimson)]/30 bg-[var(--paper-card)] p-4 text-xs shadow-sm"
                  >
                    <div className="flex items-center gap-2 font-mono-num font-bold text-[var(--signal-crimson-dark)]">
                      <FileWarning className="h-4 w-4 shrink-0" />
                      <span>
                        {kh.id} · {kh.hypothesis}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[var(--ink-secondary)]">
                      <strong className="text-[var(--ink-text)]">Evidence:</strong> {kh.empirical_result}
                    </p>
                    <p className="mt-1 text-[var(--ink-muted)]">
                      <strong className="text-[var(--ink-secondary)]">Action:</strong> {kh.action_taken}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Causal De-Biasing Transparency Card */}
            <div className="space-y-2 rounded-2xl border border-[var(--border-bone)] bg-[var(--paper-card)] p-5 text-xs shadow-sm">
              <div className="text-sm font-bold text-[var(--ink-text)]">
                Causal De-Biasing Transparency (Anti-Collider &amp; Exposure-Window Audit)
              </div>
              <p className="leading-relaxed text-[var(--ink-secondary)]">
                <strong className="text-[var(--ink-text)]">Card 01 Collider Split:</strong> Intent-to-treat All-FB first-contact away from Sentinel anchor is flat (
                {precedent.avoid_sentinel.all_fb_first_contact_all.delta_pp >= 0 ? '+' : ''}
                {precedent.avoid_sentinel.all_fb_first_contact_all.delta_pp} pp, p=
                {precedent.avoid_sentinel.all_fb_first_contact_all.p_value}, n=
                {precedent.avoid_sentinel.all_fb_first_contact_all.arm_a_n +
                  precedent.avoid_sentinel.all_fb_first_contact_all.arm_b_n}
                ); the{' '}
                <strong className="text-[var(--ink-text)]">
                  +{precedent.avoid_sentinel.planted_all.delta_pp} pp
                </strong>{' '}
                lift (p={precedent.avoid_sentinel.planted_all.p_value}; 3-site +
                {precedent.avoid_sentinel.planted_3site.delta_pp} pp) is strictly conditional post-plant conversion once planted &gt;20m away.
              </p>
              <p className="leading-relaxed text-[var(--ink-secondary)]">
                <strong className="text-[var(--ink-text)]">Card 03 Exposure-Window Caveat:</strong> Pre-first-kill &gt;=3 anti-Op util while 5v5 alive drops naive raw{' '}
                {precedent.operator_economy.anti_op_unconditioned_raw.delta_pp >= 0 ? '+' : ''}
                {precedent.operator_economy.anti_op_unconditioned_raw.delta_pp} pp to{' '}
                <strong className="text-[var(--ink-text)]">
                  {precedent.operator_economy.anti_op_pre_first_kill.delta_pp >= 0 ? '+' : ''}
                  {precedent.operator_economy.anti_op_pre_first_kill.delta_pp} pp
                </strong>{' '}
                (p={precedent.operator_economy.anti_op_pre_first_kill.p_value}, BH q=
                {precedent.operator_economy.anti_op_pre_first_kill.q_value_bh}). Because the pre-kill window [0, min(20s, t_fk)] varies with kill timing (immortal-time exposure caveat), Barrierdrop reports this strictly as an observational association rather than causal proof.
              </p>
            </div>

            {/* GRID License & Security Compliance Attestation */}
            <div className="rounded-2xl bg-[var(--obsidian-elev)] p-5 text-xs text-[var(--light-text)] shadow-md">
              <div className="flex items-center gap-2 font-mono-num font-bold uppercase text-[var(--mint)]">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>GRID LICENSE.md §4(b) &amp; §6 + Browser Security Attestation</span>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="inline-flex items-center gap-2 text-[var(--light-secondary)]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--mint)]" />
                  <span>Raw GRID files committed: {audit.license_attestation.raw_grid_files_committed}</span>
                </div>
                <div className="inline-flex items-center gap-2 text-[var(--light-secondary)]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--mint)]" />
                  <span>Riot minimap PNGs used: {audit.license_attestation.riot_minimap_pngs_used}</span>
                </div>
                <div className="inline-flex items-center gap-2 text-[var(--light-secondary)]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--mint)]" />
                  <span>Public team scope: {audit.license_attestation.public_teams_cap_mode}</span>
                </div>
                <div className="inline-flex items-center gap-2 text-[var(--light-secondary)]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--mint)]" />
                  <span>Strict CSP + Trusted Types + zero raw HTML injection</span>
                </div>
              </div>
              <p className="mt-3 border-t border-[var(--border-dark)] pt-2 text-[11px] text-[var(--light-muted)]">
                {audit.license_attestation.starter_data_hackathon_only_notice}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
