import type {
  KeyVodRound,
  LeaguePrecedentData,
  ManifestData,
  TeamBriefData,
  TeamMapBrief,
} from '../types/schema';
import { formatAbility, formatAgentName, formatCredBand } from './valorant';

export function formatVodRefCopy(vod: KeyVodRound): string {
  return `Series ${vod.series_id} · G${vod.game_number} · R${vod.round_number} vs ${vod.opponent_name} (${vod.clock_window_label}) - ${vod.trigger_tag}`;
}

export function buildBriefFilename(team: TeamBriefData, brief: TeamMapBrief): string {
  const safeTeam = team.team_name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const safeMap = brief.map_name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return `barrierdrop-${safeTeam}-${safeMap}.md`;
}

export function buildDiscordBriefMarkdown(
  team: TeamBriefData,
  brief: TeamMapBrief,
  precedent: LeaguePrecedentData,
  manifest: ManifestData,
): string {
  const lines: string[] = [];
  lines.push(
    `## BARRIERDROP BRIEF · ${team.team_name} on ${brief.display_name} (${brief.telemetry_hz} · ${brief.valid_games}g · ${brief.def_fb_rounds} Def FB)`,
  );

  if (brief.film_tier === 'LOW_FILM') {
    lines.push(
      `> [LOW FILM · VERIFY VOD] Small map sample (${brief.valid_games}g / ${brief.def_fb_rounds} Def FB). Inspect linked rounds before calling counters.`,
    );
  } else if (brief.film_tier === 'MEDIUM_FILM') {
    lines.push(
      `> [MEDIUM FILM · WIDER CI] Mid-sized sample (${brief.valid_games}g). Check 95% confidence bands and confirm primary anchor on VOD.`,
    );
  } else if (brief.film_tier === 'REFUSED') {
    lines.push(`> [REFUSED · INSUFFICIENT SAMPLE] ${brief.refusal_reason ?? 'Sample below refusal floor.'}`);
  }

  if (brief.card01_sentinel) {
    const c1 = brief.card01_sentinel;
    const splitStr = c1.sites.map((s) => `${s.label} ${s.pct}% (${s.count})`).join(' | ');
    lines.push('');
    lines.push('**01 · Buy-Phase Sentinel Anchor (0:30)**');
    lines.push(
      `- Anchors \`${c1.primary_site_label}\` in \`${c1.primary_count}/${c1.anchor_rounds}\` (${c1.primary_pct}%, 95% CI ${c1.primary_ci95[0]}-${c1.primary_ci95[1]}%) of defense rounds (${splitStr}).`,
    );
    const unanchored = c1.anchor_rounds >= 20 ? c1.sites.filter((s) => s.pct < 5.0) : [];
    for (const s of unanchored) {
      lines.push(
        `- **Un-anchored gap:** \`${s.label}\` un-anchored \`${(100 - s.pct).toFixed(1)}%\` (${s.count}/${c1.anchor_rounds} def rds).`,
      );
    }
    const av = brief.is_three_site
      ? precedent.avoid_sentinel.planted_3site
      : precedent.avoid_sentinel.planted_2site;
    const avAll = brief.is_three_site
      ? precedent.avoid_sentinel.all_fb_first_contact_3site
      : precedent.avoid_sentinel.all_fb_first_contact_2site;
    const modeTag = brief.is_three_site ? '3-Site' : '2-Site';
    lines.push(
      `> Scope: League-Wide Full-Buy (${modeTag}, Not Rival-Only) · Intent-to-treat first-contact away is flat (${avAll.delta_pp >= 0 ? '+' : ''}${avAll.delta_pp} pp, p=${avAll.p_value}). Conditional post-plant >20m away: ${av.arm_a_wr_pct}% vs ${av.arm_b_wr_pct}% (${av.delta_pp >= 0 ? '+' : ''}${av.delta_pp} pp, p=${av.p_value}).`,
    );
  }

  if (brief.card02_corridors) {
    lines.push('');
    lines.push('**02 · 0-20s Calibrated Aim Corridors (1:40-1:20)**');
    if (brief.card02_corridors.corridors.length > 0) {
      for (const cor of brief.card02_corridors.corridors.slice(0, 2)) {
        const meta = formatAbility(cor.ability);
        const cvPart = cor.cv_mae_m !== null ? ` · 5-fold CV ±${cor.cv_mae_m}m` : ' · Aim ray only';
        const kinPart = cor.kinematic_tag.replace(/_/g, ' ').toLowerCase();
        lines.push(
          `- \`${meta.name}\` (${meta.agent}) from ${cor.origin_sector} (${cor.cast_count} casts) · [${cor.p25_m}m-${cor.p75_m}m]${cvPart} · ${kinPart}.`,
        );
      }
    } else {
      lines.push('- No single Class A/C ability cleared the >=5 opening cast floor on this map.');
    }
    if (brief.card02_corridors.refused_overlays.length > 0) {
      const names = brief.card02_corridors.refused_overlays
        .map((x) => formatAbility(x.ability).name)
        .join(', ');
      lines.push(
        `- Overlay-decoupled refusal: \`${names}\` cast origin logged; landing zone withheld (target click independent of 3D view ray).`,
      );
    }
  }

  if (brief.card03_operator) {
    const c3 = brief.card03_operator;
    const nwStr = c3.networth_curve
      .map((b) => `${formatCredBand(b.band).shortCred}: ${b.rate_pct}%`)
      .join(' | ');
    const carriers = c3.team_carriers
      .slice(0, 2)
      .map(
        (p) =>
          `${p.player} (${formatAgentName(p.agent)}: ${p.operator_rounds} Op / ${p.outlaw_rounds} Outlaw)`,
      )
      .join(' · ');
    const sw = precedent.operator_economy.timing_swing_0_20s;
    lines.push('');
    lines.push('**03 · Operator Economy (4,700¤) & 0-20s Window**');
    if (carriers) lines.push(`- Primary sniper buyers: ${carriers}.`);
    lines.push(`- Team economy buy curve: ${nwStr}.`);
    lines.push(
      `- League Full-Buy Op swing (n=${sw.n_fb_op_rounds}): Early 0-20s kill ${sw.early_kill_0_20s.def_wr_pct}% Def WR -> Denied ${sw.denied_0_20s.def_wr_pct}% -> Punished 0-25s ${sw.punished_0_25s.def_wr_pct}%.`,
    );
  }

  if (brief.key_vod_rounds.length > 0) {
    lines.push('');
    lines.push('**Key VOD Rounds to Inspect**');
    brief.key_vod_rounds.forEach((v, idx) => {
      lines.push(
        `${idx + 1}. \`S${v.series_id} · G${v.game_number} · R${v.round_number}\` vs ${v.opponent_name} [${v.clock_window_label}] - ${v.trigger_tag}`,
      );
    });
  }

  lines.push('');
  lines.push(
    `*Source: Barrierdrop · Derived GRID VDP Telemetry (${manifest.corpus_summary.valid_finished_games.toLocaleString()} valid games) · https://barrierdrop.faizzz.web.id*`,
  );

  const output = lines.join('\n');
  return output.length <= 1850 ? output : `${output.slice(0, 1820)}\n*(truncated)*`;
}

export function downloadBriefMarkdownFile(
  team: TeamBriefData,
  brief: TeamMapBrief,
  precedent: LeaguePrecedentData,
  manifest: ManifestData,
): string {
  const md = buildDiscordBriefMarkdown(team, brief, precedent, manifest);
  const filename = buildBriefFilename(team, brief);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
