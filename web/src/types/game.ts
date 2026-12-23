export type ScreenMode = 'TITLE' | 'MAP' | 'COMBAT';

export type SaveStatus = 'EMPTY' | 'MAP' | 'COMBAT' | 'VICTORY' | 'DEFEAT';

export interface SaveSlotSummary {
  slot_id: number;
  label: string;
  is_empty: boolean;
  status: SaveStatus;
  current_stage: number;
  unlocked_stage: number;
  cleared_count: number;
  total_stages: number;
  player_stability: number;
  max_stability: number;
  active_node_id: string | null;
  active_enemy_name: string | null;
  active_turn: number;
  last_cleared_node_id: string | null;
  preset_name: string;
  cloud_fog_enabled: boolean;
  created_at: string | null;
  updated_at: string | null;
}

export interface SaveListResponse {
  active_slot_id: number | null;
  max_slots: number | null;
  slots: SaveSlotSummary[];
}

export type CardPreviewStatus =
  | 'victory'
  | 'safe'
  | 'warning'
  | 'danger'
  | 'guard'
  | 'blocked'
  | 'insufficient_flops';

export interface CardPreviewData {
  hand_index: number;
  card_id: string;
  status: CardPreviewStatus;
  impact_badge: string;
  headline: string;
  how_it_works: string;
  formula: string;
  next_x: number | null;
  next_y: number | null;
  error_before: number | null;
  error_after: number | null;
  block_gain: number;
  will_cover_intent: boolean;
  shield_before: number;
  shield_after: number;
  stability_penalty: number;
  will_win: boolean;
  status_cards_added: string[];
  ghost_geometry: Record<string, unknown>;
}

export interface CardData {
  index: number;
  card_id: string;
  name: string;
  card_type: 'Attack' | 'Skill' | 'Modifier' | 'Status';
  module: string;
  flops_cost: number;
  description: string;
  method_key: string;
  params: Record<string, unknown>;
  unplayable: boolean;
  can_play: boolean;
  blocked_reason: string;
  preview?: CardPreviewData | null;
}

export interface EnemyBrief {
  enemy_id: string;
  name: string;
  description: string;
  enemy_type: 'Root Finding' | 'Wave Shield' | 'ODE Growth' | 'Optimization Boss';
  formula_str: string;
  epsilon: number;
  is_boss: boolean;
  is_elite: boolean;
}

export interface EnemyData extends EnemyBrief {
  target_x: number | null;
  target_value: number | null;
  x_domain: [number, number];
  y_domain: [number, number];
  initial_x: number | null;
  initial_t: number | null;
  initial_y: number | null;
  shield_strength: number | null;
  shield_wave_harmonics: Array<{ k: number; a_k: number; b_k: number }>;
  local_minima: Array<[number, number]>;
  global_minimum: [number, number] | null;
  curve_segments: Array<Array<[number, number]>>;
  slope_field: Array<[number, number, number]>;
  flat_zones?: Array<[number, number]>;
}

export interface MapNodeData {
  node_id: string;
  stage: number;
  lane: number;
  enemy_id: string;
  title: string;
  module_tag: string;
  node_type: 'combat' | 'elite' | 'boss';
  next_nodes: string[];
  norm_x: number;
  norm_y: number;
  selectable: boolean;
  cleared: boolean;
  skipped: boolean;
  enemy: EnemyBrief;
}

export interface MapPayload {
  total_stages: number;
  current_stage: number;
  player_stability: number;
  max_stability: number;
  active_node_id: string | null;
  last_cleared_node_id: string | null;
  cleared_node_ids: string[];
  selectable_node_ids: string[];
  visited_path: string[];
  is_run_victory: boolean;
  nodes: MapNodeData[];
}

export interface NumericalResultData {
  next_x: number | null;
  current_error: number | null;
  is_divergent: boolean;
  steps_log: string[];
  visual_points: Array<[number | null, number | null]>;
  method_name: string;
  formula_display: string;
  computed_value: number | null;
  block_area: number | null;
  gradient: number | null;
  is_converged: boolean;
  stability_penalty: number;
  status_cards_to_add: string[];
  guard_triggered: boolean;
  guard_reason: string;
  visual_geometry: Record<string, unknown>;
  metadata: Record<string, unknown>;
}

export interface EnemyIntentData {
  name: string;
  damage: number;
  raw_area: number;
  interval: [number, number];
  description: string;
}

export interface CombatPayload {
  stage_label: string;
  enemy: EnemyData;
  player_stability: number;
  max_stability: number;
  flops: number;
  max_flops: number;
  block: number;
  turn_number: number;
  iteration_count: number;
  current_x: number;
  cursor_x: number;
  cursor_y: number;
  current_error: number | null;
  epsilon: number;
  bracket_a: number | null;
  bracket_b: number | null;
  taylor_order: number;
  taylor_anchor: number;
  active_shield: number;
  ode_t: number;
  ode_y: number;
  learning_rate: number;
  temperature: number;
  partition_n: number;
  next_attack_multiplier: number;
  peeked_intent: string | null;
  peeked_draw_card: string | null;
  draw_count: number;
  discard_count: number;
  exhaust_count: number;
  hand: CardData[];
  current_intent: EnemyIntentData;
  last_result: NumericalResultData | null;
  history_results: NumericalResultData[];
  academic_log: string[];
  is_victory: boolean;
  is_defeat: boolean;
  notification: string;
  concept_insight?: string;
  victory_heal_note: string;
}

export interface ExperimentConfigData {
  preset_id: string;
  preset_name: string;
  description: string;
  is_default: boolean;
  rng_seed: number | null;
  fourier_harmonics: number;
  taylor_anchor: number;
  epsilon: number;
  initial_partition_n: number;
  derivative_h: number;
  ode_euler_h: number;
  ode_rk4_h: number;
  initial_alpha: number;
  sa_temperature: number;
}

export interface CombatActionEvent {
  type: string;
  ok?: boolean;
  card_id?: string;
  card_name?: string;
  card_type?: string;
  method_key?: string;
  was_doubled?: boolean;
  is_divergent?: boolean;
  guard_triggered?: boolean;
  hp_lost?: number;
  block_gained?: number;
  shield_broken?: boolean;
  error_reduced?: boolean;
  status_added?: string[];
  is_uphill_jump?: boolean;
  trapped_local?: boolean;
  victory?: boolean;
  defeat?: boolean;
  is_defeat?: boolean;
  skipped?: boolean;
  message?: string;
  raw_damage?: number;
  blocked?: number;
  stability_lost?: number;
  slot_id?: number;
  target_screen?: 'MAP' | 'COMBAT';
  deleted?: boolean;
}

export interface GameSnapshot {
  map: MapPayload;
  combat: CombatPayload | null;
  config: ExperimentConfigData;
  presets: ExperimentConfigData[];
  active_save?: SaveSlotSummary | null;
  saves?: SaveSlotSummary[];
  cloud_fog_enabled?: boolean;
  debug_unlock_all?: boolean;
  event?: CombatActionEvent;
}

export interface HintCardRecommendation {
  hand_index: number;
  card_id: string;
  card_name: string;
  flops_cost: number;
  priority_label: string;
  reason: string;
}

export interface HintRecommendationData {
  title: string;
  enemy_analysis: string;
  live_warnings: string[];
  recommended_cards: HintCardRecommendation[];
  recommended_combos: string[];
  recommended_hand_indices: number[];
}

export interface FloatingLabelItem {
  id: number;
  text: string;
  color: string;
  x: number;
  y: number;
  large?: boolean;
}

export interface ProjectedAnchors {
  heroFeet: { x: number; y: number };
  heroHead: { x: number; y: number };
  enemyFeet: { x: number; y: number };
  enemyHead: { x: number; y: number };
}
