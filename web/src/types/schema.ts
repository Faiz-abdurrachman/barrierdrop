export type PhysicsClass =
  | 'A_BALLISTIC_CORRIDOR'
  | 'B_PLACEABLE_ANCHOR'
  | 'C_RAY_LINEUP'
  | 'D_OVERLAY_REFUSED';

export type FilmTier = 'HIGH_FILM' | 'MEDIUM_FILM' | 'LOW_FILM' | 'REFUSED' | 'ZERO_FILM';

export interface ManifestMapEntry {
  map_name: string;
  display_name: string;
  site_count: number;
  is_three_site: boolean;
  valid_games: number;
  observed_corridors_only: boolean;
  hard_refused_map: boolean;
}

export interface ManifestTeamMapSummary {
  map_name: string;
  valid_games: number;
  def_fb_rounds: number;
  film_tier: FilmTier;
  telemetry_hz: '1Hz' | '5Hz';
}

export interface ManifestTeamEntry {
  team_id: string;
  team_name: string;
  primary_hz: '1Hz' | '5Hz';
  primary_tournament: string;
  valid_games_total: number;
  default_map: string;
  is_c9: boolean;
  maps: ManifestTeamMapSummary[];
}

export interface CorpusSummary {
  raw_val_series: number;
  excluded_invalid_series: number;
  valid_series_processed: number;
  valid_finished_games: number;
  valid_rounds_parsed: number;
  total_active_teams_in_corpus: number;
  public_teams_exported: number;
  maps_total: number;
  series_1hz: number;
  series_5hz: number;
}

export interface ManifestData {
  schema_version: string;
  generated_at_utc: string;
  default_hero: { team_id: string; map_name: string };
  c9_self_scout_ids: { c9_gc: string; c9_vct: string };
  corpus_summary: CorpusSummary;
  bundle_bytes: { raw: number; gzip: number };
  maps: ManifestMapEntry[];
  teams: ManifestTeamEntry[];
  checksums_sha256_16: Record<string, string>;
}

export interface CadSiteHull {
  id: string;
  label: string;
  d: string;
  cx: number;
  cy: number;
  plant_count: number;
}

export interface CadSectorLabel {
  id: string;
  label: string;
  x: number;
  y: number;
}

export interface CadMapData {
  map_name: string;
  display_name: string;
  viewbox: string;
  site_count: number;
  is_three_site: boolean;
  valid_games: number;
  observed_corridors_only: boolean;
  transform: {
    x_multiplier: number;
    y_multiplier: number;
    x_scalar_to_add: number;
    y_scalar_to_add: number;
  };
  floor_paths: string[];
  pillar_paths: string[];
  corridor_paths: string[];
  site_hulls: CadSiteHull[];
  barrier_paths: string[];
  sector_labels: CadSectorLabel[];
}

export interface TwoArmComparison {
  arm_a_wins: number;
  arm_a_n: number;
  arm_a_wr_pct: number;
  arm_a_ci95?: [number, number];
  arm_b_wins: number;
  arm_b_n: number;
  arm_b_wr_pct: number;
  arm_b_ci95?: [number, number];
  delta_pp: number;
  p_value: number;
  q_value_bh?: number;
  statistically_significant?: boolean;
}

export interface NetWorthCurvePoint {
  band: string;
  sniper_rounds: number;
  total_rounds: number;
  rate_pct: number;
  ci95?: [number, number];
}

export interface OpSwingArm {
  def_wins: number;
  n_rounds: number;
  def_wr_pct: number;
  ci95: [number, number];
}

export interface LeaguePrecedentData {
  scope_badge: string;
  total_full_buy_rounds: number;
  avoid_sentinel: {
    planted_all: TwoArmComparison;
    planted_3site: TwoArmComparison;
    planted_2site: TwoArmComparison;
    all_fb_first_contact_all: TwoArmComparison;
    all_fb_first_contact_3site: TwoArmComparison;
    all_fb_first_contact_2site: TwoArmComparison;
    primary_display_mode: 'all_fb_first_contact_all' | 'planted_all' | 'concentration_only';
  };
  operator_economy: {
    networth_curve: NetWorthCurvePoint[];
    timing_swing_0_20s: {
      n_fb_op_rounds: number;
      early_kill_0_20s: OpSwingArm;
      denied_0_20s: OpSwingArm;
      punished_0_25s: OpSwingArm;
    };
    anti_op_pre_first_kill: TwoArmComparison;
    anti_op_unconditioned_raw: TwoArmComparison;
    anti_op_survives_debiasing: boolean;
  };
  map_sentinel_concentration_medians: Record<string, number>;
}

export interface SiteShareRow {
  site: string;
  label: string;
  count: number;
  pct: number;
  ci95: [number, number];
}

export interface AnchorCluster {
  site: string;
  label: string;
  svg_x: number;
  svg_y: number;
  cast_count: number;
  round_share_pct: number;
}

export interface BallisticOrRayCorridor {
  ability: string;
  physics_class: 'A_BALLISTIC_CORRIDOR' | 'C_RAY_LINEUP';
  cast_count: number;
  origin_sector: string;
  svg_ox: number;
  svg_oy: number;
  svg_ux: number;
  svg_uy: number;
  p25_m: number;
  p75_m: number;
  p25_svg: number;
  p75_svg: number;
  med_angle_deg: number | null;
  cv_mae_m: number | null;
  kinematic_tag: 'STATIONARY_LINEUP' | 'RUN_THROW' | 'MOVING_CAST' | '1HZ_UNSTRATIFIED';
  med_speed_cm_s: number | null;
}

export interface OverlayRefusedOrigin {
  ability: string;
  physics_class: 'D_OVERLAY_REFUSED';
  cast_count: number;
  origin_sector: string;
  svg_ox: number;
  svg_oy: number;
}

export interface SniperCarrier {
  player: string;
  agent: string;
  operator_rounds: number;
  outlaw_rounds: number;
  operator_share_pct?: number;
  outlaw_share_pct?: number;
}

export interface KeyVodRound {
  slot: string;
  rule_ref: number;
  series_id: string;
  game_number: number;
  round_number: number;
  match_date: string;
  tournament: string;
  opponent_name: string;
  team_side: string;
  telemetry_hz: number;
  clock_window_label: string;
  def_networth_band: string;
  atk_networth_band: string;
  sniper_present: string;
  sniper_role_summary: string;
  anchor_sector: string;
  plant_sector: string;
  highlight_ability: string;
  highlight_physics_class: PhysicsClass;
  highlight_kinematic_tag: string;
  round_winner_side: string;
  trigger_tag: string;
  key_metric: string;
  why_inspect: string;
}

export interface TeamMapBrief {
  map_name: string;
  display_name: string;
  is_three_site: boolean;
  film_tier: FilmTier;
  refusal_reason: string | null;
  redirect_map: string;
  telemetry_hz: '1Hz' | '5Hz';
  valid_games: number;
  map_corpus_games: number;
  def_rounds_total: number;
  def_fb_rounds: number;
  card01_sentinel: {
    anchor_rounds: number;
    primary_site: string | null;
    primary_site_label: string;
    primary_count: number;
    primary_pct: number;
    primary_ci95: [number, number];
    league_median_pct: number | null;
    deviation_vs_league_pp: number | null;
    sites: SiteShareRow[];
    anchor_clusters: AnchorCluster[];
  } | null;
  card02_corridors: {
    corridors: BallisticOrRayCorridor[];
    refused_overlays: OverlayRefusedOrigin[];
  } | null;
  card03_operator: {
    networth_curve: NetWorthCurvePoint[];
    map_carriers: SniperCarrier[];
    team_carriers: SniperCarrier[];
  } | null;
  key_vod_rounds: KeyVodRound[];
}

export interface TeamBriefData {
  team_id: string;
  team_name: string;
  primary_hz: '1Hz' | '5Hz';
  primary_tournament: string;
  valid_games_total: number;
  default_map: string;
  sniper_carriers_all_maps: SniperCarrier[];
  maps: Record<string, TeamMapBrief>;
}

export interface AuditClassARow {
  ability: string;
  agent: string;
  n_matched: number;
  med_cos: number;
  med_angle_deg: number;
  p25_m: number;
  p50_m: number;
  p75_m: number;
  cv_mae_m: number;
  cv_band_containment_pct: number;
  med_speed_cm_s: number;
}

export interface AuditClassDRow {
  ability: string;
  agent: string;
  total_casts: number;
  med_speed_cm_s: number;
  zero_speed_pct: number;
  refusal_note: string;
}

export interface WalkForwardTaskA {
  n_rounds: number;
  brier_model?: number;
  brier_league_prior?: number;
  brier_uniform?: number;
  bss_vs_league?: number;
  logloss_model?: number;
  logloss_league_prior?: number;
  top1_acc_pct?: number;
  league_prior_acc_pct?: number;
  uniform_acc_pct?: number;
  binom_p_vs_uniform?: number;
  beats_league_brier?: boolean;
}

export interface WalkForwardTaskB {
  n_rounds: number;
  op_base_rate_pct?: number;
  brier_logistic?: number;
  brier_beta_binomial?: number;
  brier_league_networth?: number;
  brier_climatology?: number;
  bss_vs_climatology?: number;
  bss_vs_league_networth?: number;
  ece_10bin_logistic?: number;
  ece_10bin_beta_binomial?: number;
  roc_auc_logistic?: number;
  roc_auc_league_networth?: number;
  pass_ece_gate?: boolean;
  active_production_model?: string;
}

export interface KilledHypothesis {
  id: string;
  hypothesis: string;
  empirical_result: string;
  action_taken: string;
}

export interface AuditMetricsData {
  schema_version: string;
  generated_at_utc: string;
  corpus: CorpusSummary;
  hygiene: {
    dual_session_splits: number;
    rolled_back_games: number;
    merged_game_anomalies: number;
    null_ability_recovered: number;
    gap_exceeded_snapped: number;
    gap_exceeded_rejected: number;
    in_grid_false_audit: {
      total_seen: number;
      scrubbed_inter_round_reset: number;
      kept_active_freezetime_anchor: number;
      excluded_other: number;
      kept_pct: number;
    };
  };
  physics: {
    total_verified_class_a_hits: number;
    verified_class_a_abilities: number;
    weighted_med_angle_deg: number;
    weighted_cv_mae_m: number;
    class_a_table: AuditClassARow[];
    downgraded_a_to_c: Array<{ ability: string; agent: string; n_matched: number; reason: string }>;
    class_d_refused_table: AuditClassDRow[];
    high_tide_ray_verification: { ability: string; class: string; total_casts: number; med_speed_cm_s: number };
    class_counts: Record<PhysicsClass, number>;
  };
  walkforward: {
    valid_series_total: number;
    burn_in_series: number;
    expanding_folds: number;
    holdout_cutoff_date: string;
    holdout_train_series: number;
    holdout_test_series: number;
    expanding_717: {
      task_a_sentinel_overall: WalkForwardTaskA;
      task_a_by_hz: Record<'1Hz' | '5Hz', WalkForwardTaskA>;
      task_a_by_prior_games: Record<string, WalkForwardTaskA>;
      task_b_op_overall: WalkForwardTaskB;
      task_b_by_hz: Record<'1Hz' | '5Hz', WalkForwardTaskB>;
      task_c_corridor_5hz: {
        n_hits_evaluated: number;
        med_angle_deg: number;
        mae_m: number;
        p25_p75_containment_pct: number;
        pass_containment_gate: boolean;
      };
    };
    holdout_2026_02_28: {
      task_a_sentinel: WalkForwardTaskA;
      task_b_op: WalkForwardTaskB;
    };
  };
  cad_verification: Array<{
    map_name: string;
    valid_games: number;
    observed_only: boolean;
    floor_loops: number;
    pillar_loops: number;
    corridor_loops: number;
    centroid_errors_m: Record<string, number>;
    max_centroid_error_m: number;
  }>;
  killed_hypotheses: KilledHypothesis[];
  license_attestation: {
    raw_grid_files_committed: number;
    riot_minimap_pngs_used: number;
    public_teams_cap_mode: string;
    max_vod_pointers_per_map: number;
    starter_data_hackathon_only_notice: string;
  };
}
