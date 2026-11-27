export type EngineKey =
  | 'diam'
  | 'rop'
  | 'age'
  | 'load'
  | 'wash'
  | 'bulk'
  | 'route'
  | 'cap'
  | 'fill'
  | 'rate'
  | 'rate_prev'
  | 'eta'
  | 'transfer_rate'
  | 'booked'
  | 'wind'
  | 'wave'
  | 'wind_slope'
  | 'wave_slope'
  | 'wind_limit'
  | 'wave_limit';

export type EngineParams = Record<EngineKey, number>;

export type OptionId = 'baseline' | 'advance_2h' | 'reserve_2m3' | 'combined';

export type ModelName = 'physics' | 'pure_ml' | 'hybrid';

export interface HealthResponse {
  status: string;
  mode: string;
  actual_decision: 'HOLD';
  actual_hsse: 'unknown';
  engine_available: boolean;
  engine_version: string;
  manifest_verified: boolean;
  manifest_sha256: string | null;
  model_sha256: string | null;
  policy_sha256: string | null;
  inference_sha256: string | null;
  horizon_h: number;
  step_min: number;
  error: string | null;
}

export interface PresetItem {
  id: 'in_support_f15' | 'ood_f1c' | string;
  label: string;
  case_basis: string;
  support_expectation: 'in_support' | 'outside_support';
  source_file: string;
  provenance: string;
  description: string;
  params: EngineParams;
}

export interface SchemaField {
  key: EngineKey;
  label: string;
  unit: string;
  group: 'Inventory' | 'Vessel' | 'Metocean' | 'Geology & rate';
  tier: 'basic' | 'advanced';
  constraint: string;
  step: number;
  training_min: number;
  training_max: number;
}

export interface SchemaOption {
  option: OptionId;
  label: string;
  description: string;
  response_cost_proxy_million: number;
  response_fuel_proxy_L: number;
}

export interface SchemaResponse {
  engine_version: string;
  horizon_h: number;
  step_min: number;
  t0_risk_horizon_h: number;
  setup_h: number;
  fields: SchemaField[];
  paired_envelopes: Array<{
    wind_limit: number;
    wave_limit: number;
    label: string;
  }>;
  locked_policy: {
    enabled: boolean;
    margin_million: number;
    allow_physics_disadvantage_million: number;
    rescue_threshold: number;
    balanced_threshold: number;
    residual90_h: {
      full: number;
      release: number;
      blocked: number;
    };
    bounds: Record<EngineKey, [number, number]>;
  };
  options: SchemaOption[];
  proxy_economics: {
    blocked_cost_million_per_h: number;
    blocked_fuel_L_per_h: number;
    co2_kg_per_L: number;
    note: string;
  };
  assumptions: string[];
}

export interface OptionOutput {
  option: OptionId;
  actual_hsse: 'unknown';
  actual_decision: 'HOLD';
  response_cost_proxy_million: number;
  response_fuel_proxy_L: number;
  physics_full_h: number;
  full_validation_error_band_h: [number, number];
  physics_release_h: number;
  release_validation_error_band_h: [number, number];
  physics_blocked_h: number;
  blocked_validation_error_band_h: [number, number];
  physics_cost_proxy_million: number;
  physics_co2_proxy_kg: number;
  pure_ml_full_h: number;
  pure_ml_release_h: number;
  pure_ml_blocked_h: number;
  pure_ml_cost_proxy_million: number;
  pure_ml_co2_proxy_kg: number;
  hybrid_full_h: number;
  hybrid_release_h: number;
  hybrid_blocked_h: number;
  hybrid_cost_proxy_million: number;
  hybrid_co2_proxy_kg: number;
}

export interface InferenceResult {
  mode: 'SYNTHETIC_SANDBOX';
  actual_decision: 'HOLD';
  actual_hsse: 'unknown';
  outside_training_marginal_range: EngineKey[];
  ai_advisory_status: 'eligible_for_sandbox_advisory' | 'research_only_outside_training_support';
  risk4: {
    physics_alert: boolean;
    ai_score_uncalibrated_research: number;
    guarded_alert: boolean;
    ai_rescue_used: boolean;
  };
  conditional_cost_min: Record<ModelName, OptionId>;
  guarded_sandbox_option: OptionId;
  ai_policy_switch: boolean;
  options: OptionOutput[];
  limitations: string;
}

export interface ForecastResponse {
  run_id: string;
  evaluated_at_utc: string;
  engine_version: string;
  input: EngineParams;
  result: InferenceResult;
}

export interface EvidenceDatasetResponse<T = Record<string, string | number | null>> {
  name: string;
  title: string;
  category: string;
  source_file: string;
  evidence_class: string;
  limitations: string;
  downloadable: boolean;
  row_count: number;
  columns: string[];
  rows: T[];
}

export interface EvidenceRegistryItem {
  name: string;
  title: string;
  category: string;
  source_file: string;
  evidence_class: string;
  limitations: string;
  format: 'csv' | 'zip';
  downloadable: boolean;
  exists: boolean;
  size_bytes: number;
  row_count: number | null;
}

export interface BenchmarksResponse {
  summary_findings: Array<{
    id: string;
    title: string;
    value: string;
    detail: string;
    source_file: string;
  }>;
  phase4: {
    label: string;
    denominator_note: string;
    alarm_summary: EvidenceDatasetResponse;
    decision_summary: EvidenceDatasetResponse;
    paired_summary: EvidenceDatasetResponse;
    weather_summary: EvidenceDatasetResponse;
  };
  phase5: {
    label: string;
    denominator_note: string;
    run_metadata: Record<string, unknown>;
    regression_benchmark: EvidenceDatasetResponse;
    alarm_benchmark: EvidenceDatasetResponse;
    decision_summary: EvidenceDatasetResponse;
    matched_fpr_classifier: EvidenceDatasetResponse;
    learning_curve: EvidenceDatasetResponse;
    shap_importance: EvidenceDatasetResponse;
  };
  phase6: {
    label: string;
    denominator_note: string;
    locked_policy: {
      enabled: boolean;
      margin: number;
      allow: number;
      rescue_threshold: number;
      balanced_threshold: number;
      residual90: Record<'full' | 'release' | 'blocked', number>;
    };
    regression_validation: EvidenceDatasetResponse;
    alarm_validation: EvidenceDatasetResponse;
    decision_validation: EvidenceDatasetResponse;
    interval_coverage: EvidenceDatasetResponse;
    support_audit: EvidenceDatasetResponse;
    gate_validation: EvidenceDatasetResponse;
    matched_fpr_classifier: EvidenceDatasetResponse;
  };
}

export type HsseStatus = 'unknown' | 'fulfilled' | 'not_fulfilled';

export interface HsseCriterion {
  id: string;
  label: string;
  requiredEvidence: string;
  status: HsseStatus;
}

export interface SensitivityAssumptions {
  blockedCostMillionPerH: number;
  blockedFuelLPerH: number;
  co2KgPerL: number;
  optionCosts: Record<OptionId, number>;
  optionFuels: Record<OptionId, number>;
}
