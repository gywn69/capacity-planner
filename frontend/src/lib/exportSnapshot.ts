import type {
  EngineParams,
  ForecastResponse,
  HealthResponse,
  HsseCriterion,
  SensitivityAssumptions,
} from '../types/api';

export interface SnapshotContext {
  lastRun: ForecastResponse;
  draftParams: EngineParams | null;
  isStale: boolean;
  health: HealthResponse | null;
  sensitivity: SensitivityAssumptions;
  hsseChecklist: HsseCriterion[];
  assumptions: string[];
}

function triggerDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportJsonSnapshot(ctx: SnapshotContext): string {
  const { lastRun, draftParams, isStale, health, sensitivity, hsseChecklist, assumptions } = ctx;
  const fulfilledCount = hsseChecklist.filter((c) => c.status === 'fulfilled').length;
  const payload = {
    snapshot_schema: 'capacity-planner-v2-evidence-snapshot',
    exported_at_utc: new Date().toISOString(),
    mode: lastRun.result.mode,
    actual_decision: 'HOLD',
    actual_hsse: 'unknown',
    is_stale_against_current_draft: isStale,
    stale_warning: isStale
      ? 'Draft inputs were modified after this run; results reflect last evaluated run only.'
      : null,
    engine: {
      version: lastRun.engine_version,
      run_id: lastRun.run_id,
      evaluated_at_utc: lastRun.evaluated_at_utc,
      manifest_sha256: health?.manifest_sha256 ?? null,
      model_sha256: health?.model_sha256 ?? null,
      policy_sha256: health?.policy_sha256 ?? null,
    },
    units: {
      time: 'hours (h), 24 h cap on full and release',
      volume: 'cubic meters (m3)',
      rate: 'm3/h',
      wind: 'm/s',
      wave: 'm (significant wave height Hs)',
      cost_proxy: 'million IDR (illustrative proxy only)',
      co2_proxy: 'kg CO2e (illustrative proxy only)',
    },
    input: lastRun.input,
    current_draft: draftParams ?? lastRun.input,
    result: lastRun.result,
    hypothetical_economic_sensitivity: {
      note: 'User-editable sensitivity assumptions; separate from frozen Phase 6 policy.',
      assumptions: sensitivity,
    },
    hypothetical_hsse_checklist: {
      note: 'Hypothetical sandbox checklist only; never authorizes actual transfer.',
      hypothetically_fulfilled_count: fulfilledCount,
      total_criteria: hsseChecklist.length,
      actual_decision_unchanged: 'HOLD',
      criteria: hsseChecklist,
    },
    assumptions,
    limitations: lastRun.result.limitations,
  };

  const tsSlug = lastRun.evaluated_at_utc.replace(/[:.]/g, '-').slice(0, 19);
  const filename = `capacity-planner-snapshot-${tsSlug}${isStale ? '-stale' : ''}.json`;
  triggerDownload(filename, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
  return filename;
}

function csvEscape(val: unknown): string {
  const s = val === null || val === undefined ? '' : String(val);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportCsvSnapshot(ctx: SnapshotContext): string {
  const { lastRun, isStale, health, hsseChecklist } = ctx;
  const baseline = lastRun.result.options.find((o) => o.option === 'baseline') ?? lastRun.result.options[0];
  const fulfilledCount = hsseChecklist.filter((c) => c.status === 'fulfilled').length;

  const metaLines = [
    ['# Capacity Planner V2 Evidence Snapshot'],
    ['# mode', lastRun.result.mode],
    ['# actual_decision', 'HOLD'],
    ['# actual_hsse', 'unknown'],
    ['# run_id', lastRun.run_id],
    ['# evaluated_at_utc', lastRun.evaluated_at_utc],
    ['# engine_version', lastRun.engine_version],
    ['# manifest_sha256', health?.manifest_sha256 ?? 'unknown'],
    ['# is_stale', String(isStale)],
    ['# guarded_sandbox_option', lastRun.result.guarded_sandbox_option],
    ['# ai_advisory_status', lastRun.result.ai_advisory_status],
    ['# hypothetically_fulfilled_hsse', `${fulfilledCount}/${hsseChecklist.length} (actual HOLD unchanged)`],
    ['# limitations', lastRun.result.limitations],
  ];

  const headers = [
    'option',
    'is_guarded_sandbox_pick',
    'actual_decision',
    'actual_hsse',
    'physics_full_h',
    'physics_release_h',
    'physics_blocked_h',
    'physics_cost_proxy_million',
    'delta_cost_proxy_million',
    'physics_co2_proxy_kg',
    'delta_co2_proxy_kg',
    'response_cost_proxy_million',
    'response_fuel_proxy_L',
    'pure_ml_full_h',
    'pure_ml_release_h',
    'pure_ml_blocked_h',
    'pure_ml_cost_proxy_million',
    'pure_ml_co2_proxy_kg',
    'hybrid_full_h',
    'hybrid_release_h',
    'hybrid_blocked_h',
    'hybrid_cost_proxy_million',
    'hybrid_co2_proxy_kg',
  ];

  const rows = lastRun.result.options.map((opt) => {
    const isBaseline = opt.option === 'baseline';
    const dCost = isBaseline ? 0 : opt.physics_cost_proxy_million - baseline.physics_cost_proxy_million;
    const dCo2 = isBaseline ? 0 : opt.physics_co2_proxy_kg - baseline.physics_co2_proxy_kg;
    return [
      opt.option,
      opt.option === lastRun.result.guarded_sandbox_option,
      opt.actual_decision,
      opt.actual_hsse,
      opt.physics_full_h,
      opt.physics_release_h,
      opt.physics_blocked_h,
      opt.physics_cost_proxy_million,
      dCost,
      opt.physics_co2_proxy_kg,
      dCo2,
      opt.response_cost_proxy_million,
      opt.response_fuel_proxy_L,
      opt.pure_ml_full_h,
      opt.pure_ml_release_h,
      opt.pure_ml_blocked_h,
      opt.pure_ml_cost_proxy_million,
      opt.pure_ml_co2_proxy_kg,
      opt.hybrid_full_h,
      opt.hybrid_release_h,
      opt.hybrid_blocked_h,
      opt.hybrid_cost_proxy_million,
      opt.hybrid_co2_proxy_kg,
    ];
  });

  const csvContent = [
    ...metaLines.map((line) => line.map(csvEscape).join(',')),
    headers.map(csvEscape).join(','),
    ...rows.map((r) => r.map(csvEscape).join(',')),
  ].join('\n');

  const tsSlug = lastRun.evaluated_at_utc.replace(/[:.]/g, '-').slice(0, 19);
  const filename = `capacity-planner-snapshot-${tsSlug}${isStale ? '-stale' : ''}.csv`;
  triggerDownload(filename, csvContent, 'text/csv;charset=utf-8');
  return filename;
}
