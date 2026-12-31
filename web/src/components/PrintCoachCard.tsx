import type {
  CadMapData,
  LeaguePrecedentData,
  ManifestData,
  TeamBriefData,
  TeamMapBrief,
} from '../types/schema';
import { BlueprintCanvas } from './BlueprintCanvas';
import { formatAbility, formatAgentName, formatCredBand } from '../lib/valorant';

interface PrintCoachCardProps {
  team: TeamBriefData;
  brief: TeamMapBrief;
  cad: CadMapData;
  precedent: LeaguePrecedentData;
  manifest: ManifestData;
}

/**
 * 1-Page Landscape A4 / US-Letter Ink-Saver Print Card (safe box <= 252mm x 180mm).
 */
export function PrintCoachCard({ team, brief, cad, precedent, manifest }: PrintCoachCardProps) {
  const c1 = brief.card01_sentinel;
  const c2 = brief.card02_corridors;
  const c3 = brief.card03_operator;
  const avoidArm = brief.is_three_site
    ? precedent.avoid_sentinel.planted_3site
    : precedent.avoid_sentinel.planted_2site;
  const avoidAllFb = brief.is_three_site
    ? precedent.avoid_sentinel.all_fb_first_contact_3site
    : precedent.avoid_sentinel.all_fb_first_contact_2site;
  const sw = precedent.operator_economy.timing_swing_0_20s;

  return (
    <div className="print-only print-sheet text-[#0f172a]">
      <header className="mb-2 flex items-baseline justify-between border-b border-[#334155] pb-1.5">
        <div>
          <span className="font-mono-num text-xs font-bold uppercase tracking-wider text-[#0369a1]">
            BARRIERDROP MATCH BRIEF
          </span>
          <h1 className="text-base font-bold text-[#0f172a]">
            {team.team_name} · {brief.display_name} ({brief.telemetry_hz})
          </h1>
        </div>
        <div className="text-right font-mono-num text-[10px] text-[#475569]">
          <div>
            {brief.film_tier.replace(/_/g, ' ')} · {brief.valid_games}g · {brief.def_fb_rounds} Def FB
          </div>
          <div>barrierdrop.faizzz.web.id · {manifest.corpus_summary.valid_finished_games} valid games</div>
        </div>
      </header>

      <div className="print-split">
        <div className="print-map-box">
          <BlueprintCanvas
            cad={cad}
            brief={brief}
            activeRule="all"
            showLayer1={true}
            showLayer2={true}
            compact={true}
            instanceKey="print-card"
          />
        </div>

        <div>
          {brief.film_tier === 'REFUSED' ? (
            <div className="print-card">
              <div className="font-mono-num text-xs font-bold text-[#c2410c]">
                REFUSED · INSUFFICIENT SAMPLE ({brief.map_corpus_games} CORPUS GAMES)
              </div>
              <p className="mt-1 text-xs text-[#1e293b]">{brief.refusal_reason}</p>
            </div>
          ) : (
            <>
              {c1 && (
                <div className="print-card">
                  <div className="flex justify-between font-mono-num text-[11px] font-bold text-[#0369a1]">
                    <span>01 · BUY-PHASE SENTINEL ANCHOR (0:30)</span>
                    <span>
                      {c1.primary_site_label} {c1.primary_pct}% ({c1.primary_count}/{c1.anchor_rounds})
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#1e293b]">
                    {c1.sites.map((s) => `${s.label}: ${s.pct}% (${s.count})`).join(' · ')} · 95% CI {c1.primary_ci95[0]}-
                    {c1.primary_ci95[1]}%.
                    {c1.anchor_rounds >= 20 &&
                      c1.sites
                        .filter((s) => s.pct < 5.0)
                        .map((s) => ` Un-anchored gap: ${s.label} ${(100 - s.pct).toFixed(1)}% un-anchored.`)
                        .join('')}
                  </p>
                  <p className="mt-0.5 text-[10px] text-[#475569]">
                    League Full-Buy (Not Rival-Only): First-contact away is flat ({avoidAllFb.delta_pp >= 0 ? '+' : ''}
                    {avoidAllFb.delta_pp} pp, p={avoidAllFb.p_value.toFixed(3)}). Conditional post-plant &gt;20m away:{' '}
                    {avoidArm.arm_a_wr_pct}% vs {avoidArm.arm_b_wr_pct}% ({avoidArm.delta_pp >= 0 ? '+' : ''}
                    {avoidArm.delta_pp} pp, p={avoidArm.p_value.toFixed(4)}).
                  </p>
                </div>
              )}

              {c2 && (
                <div className="print-card">
                  <div className="font-mono-num text-[11px] font-bold text-[#c2410c]">
                    02 · 0-20S CALIBRATED AIM CORRIDORS (1:40-1:20)
                  </div>
                  {c2.corridors.slice(0, 2).map((cor) => {
                    const meta = formatAbility(cor.ability);
                    return (
                      <p key={cor.ability} className="mt-0.5 text-[11px] text-[#1e293b]">
                        <strong>{meta.name}</strong> ({meta.agent} · {cor.origin_sector}, n={cor.cast_count}) · {cor.p25_m}-{cor.p75_m}m
                        {cor.cv_mae_m != null ? ` · CV ±${cor.cv_mae_m}m` : ' · Aim ray only'} ·{' '}
                        {cor.kinematic_tag.replace(/_/g, ' ')}
                      </p>
                    );
                  })}
                  {c2.refused_overlays.length > 0 && (
                    <p className="mt-0.5 text-[10px] text-[#475569]">
                      Overlay-decoupled refused:{' '}
                      {c2.refused_overlays.map((x) => formatAbility(x.ability).name).join(', ')} (origin only; landing withheld).
                    </p>
                  )}
                </div>
              )}

              {c3 && (
                <div className="print-card">
                  <div className="flex justify-between font-mono-num text-[11px] font-bold text-[#c2410c]">
                    <span>03 · OPERATOR TRIGGER (4,700¤) &amp; 0-20S WINDOW</span>
                    <span>{(c3.networth_curve[3]?.rate_pct ?? 0).toFixed(1)}% at 35k+¤</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#1e293b]">
                    Buyers:{' '}
                    {c3.team_carriers
                      .slice(0, 3)
                      .map(
                        (p) =>
                          `${p.player} (${formatAgentName(p.agent)} ${p.operator_rounds} Op/${p.outlaw_rounds} Outlaw)`
                      )
                      .join(' · ')}
                  </p>
                  <p className="mt-0.5 text-[10px] text-[#475569]">
                    Economy:{' '}
                    {c3.networth_curve
                      .map((b) => `${formatCredBand(b.band).shortCred} ${b.rate_pct}%`)
                      .join(' | ')}{' '}
                    · 0-20s Op Swing: {sw.early_kill_0_20s.def_wr_pct}% → {sw.denied_0_20s.def_wr_pct}% →{' '}
                    {sw.punished_0_25s.def_wr_pct}%.
                  </p>
                </div>
              )}
            </>
          )}

          {/* Compact 5-Row VOD Checklist */}
          <div className="mt-1.5 border-t border-[#cbd5e1] pt-1.5">
            <div className="font-mono-num text-[10px] font-bold uppercase text-[#475569]">
              KEY VOD ROUNDS CHECKLIST (SUMMARY JUMP POINTERS)
            </div>
            <ul className="mt-1 space-y-0.5 text-[10px] text-[#1e293b]">
              {brief.key_vod_rounds.slice(0, 5).map((v) => (
                <li key={v.slot} className="font-mono-num">
                  [ ] S{v.series_id} G{v.game_number} R{v.round_number} vs {v.opponent_name} ({v.clock_window_label}) — {v.trigger_tag}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
