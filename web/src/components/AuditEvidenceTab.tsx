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
            <p className="mt-1.5 text-xs text-[var(--light-secondary)]">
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
          className="mt-4 flex flex-nowrap gap-2 overflow-x-auto border-t border-[var(--border-dark)] pt-3 pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0"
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
              className={`nav-brush-link shrink-0 whitespace-nowrap text-xs font-bold ${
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

      {/* CALM EYE-FRIENDLY OBSIDIAN-TEAL TACTICAL AUDIT DOSSIER */}
      <div className="dossier-shell rounded-3xl p-5 text-[var(--light-text)] md:p-7">
        {/* SUB-TAB 1: 4-CLASS PHYSICS HONESTY CONTRACT */}
        {subTab === 'physics' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <div className="dossier-card-slate rounded-2xl p-4 sm:p-5">
                <div className="text-xs font-semibold text-[var(--light-muted)]">5Hz Class-A Hits</div>
                <div className="font-display mt-2 text-3xl font-extrabold leading-none text-[var(--light-text)]">
                  {audit.physics.total_verified_class_a_hits.toLocaleString()}
                </div>
              </div>
              <div className="dossier-card-emerald rounded-2xl p-4 sm:p-5">
                <div className="text-xs font-semibold text-[var(--light-muted)]">Weighted Aim Angle</div>
                <div className="font-display mt-2 text-3xl font-extrabold leading-none text-[var(--mint-brush)]">
                  {audit.physics.weighted_med_angle_deg}°
                </div>
              </div>
              <div className="dossier-card-crimson rounded-2xl p-4 sm:p-5">
                <div className="text-xs font-semibold text-[var(--light-muted)]">5-Fold GroupKFold MAE</div>
                <div className="font-display mt-2 text-3xl font-extrabold leading-none text-[#ff8f96]">
                  ±{audit.physics.weighted_cv_mae_m}m
                </div>
              </div>
              <div className="dossier-card-slate rounded-2xl p-4 sm:p-5">
                <div className="text-xs font-semibold text-[var(--light-muted)]">Harbor High Tide</div>
                <div className="mt-2.5 font-mono-num text-xs font-bold text-[var(--light-text)]">
                  {audit.physics.high_tide_ray_verification.class} (
                  {audit.physics.high_tide_ray_verification.med_speed_cm_s} cm/s)
                </div>
              </div>
            </div>

            <div className="dossier-card-emerald rounded-2xl p-5 sm:p-6">
              <h3 className="text-sm font-bold text-[var(--mint-brush)]">
                Class A — Verified Ballistic Aim Corridors (5-Fold Series-Grouped CV)
              </h3>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left font-mono-num text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-dark-strong)] text-[11px] uppercase text-[var(--light-muted)]">
                      <th className="py-2.5 pr-3">Ability</th>
                      <th className="py-2.5 pr-3">Agent</th>
                      <th className="py-2.5 pr-3 text-right">Matched Hits</th>
                      <th className="py-2.5 pr-3 text-right">Med Cos</th>
                      <th className="py-2.5 pr-3 text-right">Med Angle</th>
                      <th className="py-2.5 pr-3 text-right">P25-P75 (m)</th>
                      <th className="py-2.5 pr-3 text-right">5-Fold CV MAE</th>
                      <th className="py-2.5 text-right">Band Hit %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-dark)] text-[var(--light-secondary)]">
                    {audit.physics.class_a_table.map((row) => (
                      <tr key={row.ability} className="transition-colors hover:bg-[var(--mint-brush)]/5">
                        <td className="py-2.5 pr-3 font-bold text-[var(--light-text)]">
                          {formatAbility(row.ability).name}
                        </td>
                        <td className="py-2.5 pr-3">{formatAgentName(row.agent)}</td>
                        <td className="py-2.5 pr-3 text-right">{row.n_matched.toLocaleString()}</td>
                        <td className="py-2.5 pr-3 text-right font-semibold text-[var(--mint-brush)]">
                          {row.med_cos.toFixed(4)}
                        </td>
                        <td className="py-2.5 pr-3 text-right">{row.med_angle_deg}°</td>
                        <td className="py-2.5 pr-3 text-right">
                          {row.p25_m}-{row.p75_m}m
                        </td>
                        <td className="py-2.5 pr-3 text-right font-bold text-[#ff8f96]">
                          ±{row.cv_mae_m}m
                        </td>
                        <td className="py-2.5 text-right font-semibold text-[var(--light-text)]">
                          {row.cv_band_containment_pct}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="dossier-card-crimson rounded-2xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#ff8f96]">
                  Class D — Overlay-Decoupled Abilities Explicitly Refused (Landing Zones Withheld)
                </h3>
                <span className="rounded-full border border-[var(--signal-crimson)]/45 bg-[var(--signal-crimson)]/14 px-3 py-1 font-mono-num text-[10px] font-bold uppercase text-[#ff9ca1]">
                  ZERO FAKE LANDINGS
                </span>
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left font-mono-num text-xs">
                  <thead>
                    <tr className="border-b border-[var(--signal-crimson)]/45 text-[11px] uppercase text-[var(--light-muted)]">
                      <th className="py-2.5 pr-3">Ability</th>
                      <th className="py-2.5 pr-3">Agent</th>
                      <th className="py-2.5 pr-3 text-right">Casts</th>
                      <th className="py-2.5 pr-3 text-right">Med Speed</th>
                      <th className="py-2.5 pr-3 text-right">Zero-Speed %</th>
                      <th className="py-2.5">Physical Refusal Rationale</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-dark)] text-[var(--light-secondary)]">
                    {audit.physics.class_d_refused_table.slice(0, 8).map((row) => (
                      <tr key={row.ability} className="transition-colors hover:bg-[var(--signal-crimson)]/5">
                        <td className="py-2.5 pr-3 font-bold text-[var(--light-text)]">
                          {formatAbility(row.ability).name}
                        </td>
                        <td className="py-2.5 pr-3">{formatAgentName(row.agent)}</td>
                        <td className="py-2.5 pr-3 text-right">{row.total_casts.toLocaleString()}</td>
                        <td className="py-2.5 pr-3 text-right">{row.med_speed_cm_s} cm/s</td>
                        <td className="py-2.5 pr-3 text-right">{row.zero_speed_pct}%</td>
                        <td className="py-2.5 font-sans text-xs text-[var(--light-muted)]">{row.refusal_note}</td>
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
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <div className="dossier-card-slate rounded-2xl p-4 sm:p-5">
                <div className="text-xs font-semibold text-[var(--light-muted)]">Raw -&gt; Valid Series</div>
                <div className="font-display mt-2 text-3xl font-extrabold leading-none text-[var(--light-text)]">
                  {audit.corpus.raw_val_series} → {audit.corpus.valid_series_processed}
                </div>
                <div className="mt-1.5 font-mono-num text-[11px] text-[var(--light-muted)]">
                  {audit.corpus.excluded_invalid_series} invalid excluded
                </div>
              </div>
              <div className="dossier-card-emerald rounded-2xl p-4 sm:p-5">
                <div className="text-xs font-semibold text-[var(--light-muted)]">Valid Games / Rounds</div>
                <div className="font-display mt-2 text-3xl font-extrabold leading-none text-[var(--mint-brush)]">
                  {audit.corpus.valid_finished_games.toLocaleString()}g /{' '}
                  {audit.corpus.valid_rounds_parsed.toLocaleString()}
                </div>
              </div>
              <div className="dossier-card-slate rounded-2xl p-4 sm:p-5">
                <div className="text-xs font-semibold text-[var(--light-muted)]">Cadence Separation</div>
                <div className="font-display mt-2 text-3xl font-extrabold leading-none text-[var(--light-text)]">
                  {audit.corpus.series_5hz} (5Hz) / {audit.corpus.series_1hz} (1Hz)
                </div>
              </div>
              <div className="dossier-card-crimson rounded-2xl p-4 sm:p-5">
                <div className="text-xs font-semibold text-[var(--light-muted)]">in_grid:false Scrubbed</div>
                <div className="font-display mt-2 text-3xl font-extrabold leading-none text-[#ff8f96]">
                  {igf.scrubbed_inter_round_reset.toLocaleString()}
                </div>
                <div className="mt-1.5 font-mono-num text-[11px] text-[var(--light-muted)]">
                  Kept buy-phase: {igf.kept_active_freezetime_anchor} ({igf.kept_pct}%)
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="dossier-card-slate rounded-2xl p-5 text-xs sm:p-6">
                <h3 className="text-sm font-bold text-[var(--light-text)]">8-Guard Hygiene Ledger</h3>
                <dl className="mt-4 space-y-2.5 font-mono-num">
                  <div className="flex justify-between border-b border-[var(--border-dark)] pb-2">
                    <dt className="text-[var(--light-muted)]">Dual-session splits (grid-started-feed)</dt>
                    <dd className="font-bold text-[var(--light-text)]">{audit.hygiene.dual_session_splits}</dd>
                  </div>
                  <div className="flex justify-between border-b border-[var(--border-dark)] pb-2">
                    <dt className="text-[var(--light-muted)]">Rolled-back games purged</dt>
                    <dd className="font-bold text-[var(--light-text)]">{audit.hygiene.rolled_back_games}</dd>
                  </div>
                  <div className="flex justify-between border-b border-[var(--border-dark)] pb-2">
                    <dt className="text-[var(--light-muted)]">Merged-game map anomalies isolated</dt>
                    <dd className="font-bold text-[var(--light-text)]">{audit.hygiene.merged_game_anomalies}</dd>
                  </div>
                  <div className="flex justify-between border-b border-[var(--border-dark)] pb-2">
                    <dt className="text-[var(--light-muted)]">Null supplement abilities recovered</dt>
                    <dd className="font-bold text-[var(--light-text)]">{audit.hygiene.null_ability_recovered}</dd>
                  </div>
                  <div className="flex justify-between border-b border-[var(--border-dark)] pb-2">
                    <dt className="text-[var(--light-muted)]">gap_exceeded snapped (nearest frame)</dt>
                    <dd className="font-bold text-[var(--light-text)]">
                      {audit.hygiene.gap_exceeded_snapped.toLocaleString()}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[var(--light-muted)]">gap_exceeded rejected (&gt;500/1200ms)</dt>
                    <dd className="font-bold text-[#ff8f96]">
                      {audit.hygiene.gap_exceeded_rejected.toLocaleString()}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="dossier-card-slate rounded-2xl p-5 text-xs sm:p-6">
                <h3 className="text-sm font-bold text-[var(--light-text)]">13-Map valorant-api CAD Verification</h3>
                <div className="mt-4 max-h-64 overflow-y-auto">
                  <table className="w-full border-collapse font-mono-num text-[11px]">
                    <thead>
                      <tr className="border-b border-[var(--border-dark-strong)] text-[var(--light-muted)]">
                        <th className="py-2 text-left">Map</th>
                        <th className="py-2 text-right">Games</th>
                        <th className="py-2 text-right">Mode</th>
                        <th className="py-2 text-right">Max Anchor Drift</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-dark)] text-[var(--light-secondary)]">
                      {audit.cad_verification.map((c) => (
                        <tr key={c.map_name} className="hover:bg-[var(--mint-brush)]/5">
                          <td className="py-2 font-bold uppercase text-[var(--light-text)]">{c.map_name}</td>
                          <td className="py-2 text-right">{c.valid_games}</td>
                          <td className="py-2 text-right">
                            <span className={c.observed_only ? 'font-bold text-[#ff8f96]' : 'text-[var(--mint-brush)]'}>
                              {c.observed_only ? 'OBSERVED_ONLY' : '60CM_MANHATTAN'}
                            </span>
                          </td>
                          <td className="py-2 text-right font-semibold text-[var(--light-text)]">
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
            <div className="dossier-card-emerald rounded-2xl px-5 py-4 text-xs text-[var(--light-secondary)]">
              <div className="font-mono-num font-bold uppercase text-[var(--mint-brush)]">
                {wf.expanding_folds} Chronological Folds · {wf.holdout_cutoff_date} Future Holdout ({wf.holdout_train_series} train → {wf.holdout_test_series} test)
              </div>
              <p className="mt-1.5 leading-relaxed">
                Priors are trained strictly on earlier matches across {wf.expanding_folds} expanding chronological series folds (after {wf.burn_in_series}-series burn-in) and evaluated on {wf.holdout_test_series} unseen 2026 series after {wf.holdout_cutoff_date}.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {/* Task A */}
              <div className="dossier-card-emerald rounded-2xl p-5 text-xs sm:p-6">
                <h3 className="text-sm font-bold text-[var(--mint-brush)]">
                  Task A — Sentinel Anchor Persistence (Dirichlet-Multinomial)
                </h3>
                <dl className="mt-4 space-y-2.5 font-mono-num">
                  <div className="flex justify-between border-b border-[var(--border-dark)] pb-2">
                    <dt className="text-[var(--light-muted)]">Expanding Model Brier (n={exp.task_a_sentinel_overall.n_rounds})</dt>
                    <dd className="font-bold text-[var(--light-text)]">{exp.task_a_sentinel_overall.brier_model}</dd>
                  </div>
                  <div className="flex justify-between border-b border-[var(--border-dark)] pb-2">
                    <dt className="text-[var(--light-muted)]">League-Prior Baseline Brier</dt>
                    <dd className="text-[var(--light-secondary)]">{exp.task_a_sentinel_overall.brier_league_prior}</dd>
                  </div>
                  <div className="flex justify-between border-b border-[var(--border-dark)] pb-2">
                    <dt className="text-[var(--light-muted)]">Top-1 Accuracy vs Uniform</dt>
                    <dd className="font-bold text-[var(--mint-brush)]">
                      {exp.task_a_sentinel_overall.top1_acc_pct}% vs {exp.task_a_sentinel_overall.uniform_acc_pct}%
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[var(--light-muted)]">{wf.holdout_cutoff_date} Holdout Top-1</dt>
                    <dd className="font-bold text-[var(--light-text)]">
                      {hold.task_a_sentinel.top1_acc_pct}% (Brier {hold.task_a_sentinel.brier_model})
                    </dd>
                  </div>
                </dl>

                <div className="mt-5 border-t border-[var(--border-dark)] pt-4">
                  <div className="font-mono-num text-[10px] font-bold uppercase text-[var(--light-muted)]">
                    Stratified by Prior Team Games (Empirically Grounds LOW vs HIGH FILM)
                  </div>
                  <div className="mt-2.5 grid grid-cols-3 gap-2.5 font-mono-num text-[11px]">
                    {Object.entries(exp.task_a_by_prior_games).map(([bucket, m]) => (
                      <div key={bucket} className="rounded-xl border border-[var(--border-dark)] bg-[var(--obsidian-deep)]/85 p-3">
                        <div className="text-[var(--light-muted)]">Prior {bucket}g</div>
                        <div className="font-display mt-1 text-2xl font-extrabold leading-none text-[var(--light-text)]">
                          {m.top1_acc_pct ?? 0}%
                        </div>
                        <div className="mt-1 text-[10px] text-[var(--light-muted)]">BS {m.brier_model ?? 0}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Task B & Task C */}
              <div className="space-y-5">
                <div className="dossier-card-crimson rounded-2xl p-5 text-xs sm:p-6">
                  <h3 className="text-sm font-bold text-[#ff8f96]">
                    Task B — Operator Buy-Trigger Calibration (Auto-Gated ECE &lt;= 0.03)
                  </h3>
                  <dl className="mt-4 space-y-2.5 font-mono-num">
                    <div className="flex justify-between gap-2 border-b border-[var(--border-dark)] pb-2">
                      <dt className="text-[var(--light-muted)]">Active Calibrated Model</dt>
                      <dd className="text-right font-bold text-[var(--mint-brush)]">
                        {exp.task_b_op_overall.active_production_model} (ECE {exp.task_b_op_overall.ece_10bin_beta_binomial})
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2 border-b border-[var(--border-dark)] pb-2">
                      <dt className="text-[var(--light-muted)]">Beta-Binomial vs League NW Brier</dt>
                      <dd className="font-bold text-[var(--light-text)]">
                        {exp.task_b_op_overall.brier_beta_binomial} vs {exp.task_b_op_overall.brier_league_networth}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2 border-b border-[var(--border-dark)] pb-2">
                      <dt className="text-[var(--light-muted)]">L2 Logistic Benchmark (Auto-Gated)</dt>
                      <dd className="text-right text-[var(--light-secondary)]">
                        BS {exp.task_b_op_overall.brier_logistic} · AUC {exp.task_b_op_overall.roc_auc_logistic} · ECE {exp.task_b_op_overall.ece_10bin_logistic} (&gt;0.03)
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2 border-b border-[var(--border-dark)] pb-2">
                      <dt className="text-[var(--light-muted)]">Brier Skill Score (vs Clim / vs NW)</dt>
                      <dd className="font-bold text-[var(--light-text)]">
                        +{exp.task_b_op_overall.bss_vs_climatology} / +{exp.task_b_op_overall.bss_vs_league_networth}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[var(--light-muted)]">{wf.holdout_cutoff_date} Holdout ({hold.task_b_op.active_production_model})</dt>
                      <dd className="text-right text-[var(--light-secondary)]">
                        AUC {hold.task_b_op.roc_auc_logistic} · Log ECE {hold.task_b_op.ece_10bin_logistic}
                      </dd>
                    </div>
                  </dl>
                  <p className="mt-4 border-t border-[var(--border-dark)] pt-3 text-[11px] leading-relaxed text-[var(--light-muted)]">
                    The automated ECE &lt;= 0.03 kill-switch caught linear-logit tail overconfidence (0.0358 as Op rate plateaus at 58.1% above 35k¤) and promoted Beta-Binomial NetWorth (ECE 0.0187) without post-hoc holdout peeking.
                  </p>
                </div>

                <div className="dossier-card-slate rounded-2xl p-5 text-xs sm:p-6">
                  <h3 className="text-sm font-bold text-[var(--light-text)]">
                    Task C — 5Hz Corridor Causal [P25..P75] Containment
                  </h3>
                  <dl className="mt-4 space-y-2.5 font-mono-num">
                    <div className="flex justify-between border-b border-[var(--border-dark)] pb-2">
                      <dt className="text-[var(--light-muted)]">Evaluated 5Hz Hits</dt>
                      <dd className="font-bold text-[var(--light-text)]">
                        {exp.task_c_corridor_5hz.n_hits_evaluated.toLocaleString()}
                      </dd>
                    </div>
                    <div className="flex justify-between border-b border-[var(--border-dark)] pb-2">
                      <dt className="text-[var(--light-muted)]">Out-of-Sample Angle / MAE</dt>
                      <dd className="font-bold text-[var(--light-text)]">
                        {exp.task_c_corridor_5hz.med_angle_deg}° / ±{exp.task_c_corridor_5hz.mae_m}m
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[var(--light-muted)]">[P25..P75] Containment (Nominal 50%)</dt>
                      <dd className="font-bold text-[var(--mint-brush)]">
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
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-bold text-[#ff8f96]">
                Empirical Falsification Ledger (Hypotheses Killed Before Shipping)
              </h3>
              <div className="mt-3.5 space-y-3">
                {audit.killed_hypotheses.map((kh) => (
                  <div key={kh.id} className="dossier-card-crimson rounded-2xl p-4 text-xs sm:p-5">
                    <div className="flex items-center gap-2 font-mono-num font-bold text-[#ff9ca1]">
                      <FileWarning className="h-4 w-4 shrink-0 text-[var(--signal-crimson)]" />
                      <span>
                        {kh.id} · {kh.hypothesis}
                      </span>
                    </div>
                    <p className="mt-2 leading-relaxed text-[var(--light-secondary)]">
                      <strong className="text-[var(--light-text)]">Evidence:</strong> {kh.empirical_result}
                    </p>
                    <p className="mt-1.5 leading-relaxed text-[var(--light-muted)]">
                      <strong className="text-[var(--light-secondary)]">Action:</strong> {kh.action_taken}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Causal De-Biasing Transparency Card */}
            <div className="dossier-card-slate space-y-2.5 rounded-2xl p-5 text-xs sm:p-6">
              <div className="text-sm font-bold text-[var(--light-text)]">
                Causal De-Biasing Transparency (Anti-Collider &amp; Exposure-Window Audit)
              </div>
              <p className="leading-relaxed text-[var(--light-secondary)]">
                <strong className="text-[var(--light-text)]">Card 01 Collider Split:</strong> Intent-to-treat All-FB first-contact away from Sentinel anchor is flat (
                {precedent.avoid_sentinel.all_fb_first_contact_all.delta_pp >= 0 ? '+' : ''}
                {precedent.avoid_sentinel.all_fb_first_contact_all.delta_pp} pp, p=
                {precedent.avoid_sentinel.all_fb_first_contact_all.p_value}, n=
                {precedent.avoid_sentinel.all_fb_first_contact_all.arm_a_n +
                  precedent.avoid_sentinel.all_fb_first_contact_all.arm_b_n}
                ); the{' '}
                <strong className="text-[var(--mint-brush)]">
                  +{precedent.avoid_sentinel.planted_all.delta_pp} pp
                </strong>{' '}
                lift (p={precedent.avoid_sentinel.planted_all.p_value}; 3-site +
                {precedent.avoid_sentinel.planted_3site.delta_pp} pp) is strictly conditional post-plant conversion once planted &gt;20m away.
              </p>
              <p className="leading-relaxed text-[var(--light-secondary)]">
                <strong className="text-[var(--light-text)]">Card 03 Exposure-Window Caveat:</strong> Pre-first-kill &gt;=3 anti-Op util while 5v5 alive drops naive raw{' '}
                {precedent.operator_economy.anti_op_unconditioned_raw.delta_pp >= 0 ? '+' : ''}
                {precedent.operator_economy.anti_op_unconditioned_raw.delta_pp} pp to{' '}
                <strong className="text-[var(--light-text)]">
                  {precedent.operator_economy.anti_op_pre_first_kill.delta_pp >= 0 ? '+' : ''}
                  {precedent.operator_economy.anti_op_pre_first_kill.delta_pp} pp
                </strong>{' '}
                (p={precedent.operator_economy.anti_op_pre_first_kill.p_value}, BH q=
                {precedent.operator_economy.anti_op_pre_first_kill.q_value_bh}). Because the pre-kill window [0, min(20s, t_fk)] varies with kill timing (immortal-time exposure caveat), Barrierdrop reports this strictly as an observational association rather than causal proof.
              </p>
            </div>

            {/* GRID License & Security Compliance Attestation */}
            <div className="dossier-card-emerald rounded-2xl p-5 text-xs text-[var(--light-text)] sm:p-6">
              <div className="flex items-center gap-2 font-mono-num font-bold uppercase text-[var(--mint-brush)]">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>GRID LICENSE.md §4(b) &amp; §6 + Browser Security Attestation</span>
              </div>
              <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="inline-flex items-center gap-2 text-[var(--light-secondary)]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--mint-brush)]" />
                  <span>Raw GRID files committed: {audit.license_attestation.raw_grid_files_committed}</span>
                </div>
                <div className="inline-flex items-center gap-2 text-[var(--light-secondary)]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--mint-brush)]" />
                  <span>Riot minimap PNGs used: {audit.license_attestation.riot_minimap_pngs_used}</span>
                </div>
                <div className="inline-flex items-center gap-2 text-[var(--light-secondary)]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--mint-brush)]" />
                  <span>Public team scope: {audit.license_attestation.public_teams_cap_mode}</span>
                </div>
                <div className="inline-flex items-center gap-2 text-[var(--light-secondary)]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--mint-brush)]" />
                  <span>Strict CSP + Trusted Types + zero raw HTML injection</span>
                </div>
              </div>
              <p className="mt-4 border-t border-[var(--border-dark)] pt-3 text-[11px] text-[var(--light-muted)]">
                {audit.license_attestation.starter_data_hackathon_only_notice}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
