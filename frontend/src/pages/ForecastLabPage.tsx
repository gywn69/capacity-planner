import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import * as Tabs from '@radix-ui/react-tabs';
import type * as echarts from 'echarts';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { useScenario } from '../context/ScenarioContext';
import { api } from '../lib/api';
import { BASE_AXIS, BASE_TEXT_STYLE, BASE_TOOLTIP, CHART_COLORS } from '../lib/chartTheme';
import {
  formatHorizonHours,
  formatScore,
  OPTION_LABELS,
  OPTION_SHORT_LABELS,
} from '../lib/format';
import type { EvidenceDatasetResponse, OptionId } from '../types/api';
import { ChartFrame } from '../components/ui/ChartFrame';
import { Disclosure } from '../components/ui/Disclosure';
import { EmptyErrorState } from '../components/ui/EmptyErrorState';
import { RouteHeading } from '../components/ui/RouteHeading';
import { StatusBadge } from '../components/ui/StatusBadge';

const OPTION_ORDER: OptionId[] = ['baseline', 'advance_2h', 'reserve_2m3', 'combined'];

const SHAP_LABELS: Record<string, string> = {
  rate: 'Current inflow rate (m3/h)',
  wind: 'Initial 10 m wind speed (m/s)',
  fill: 'Current synthetic fill (m3)',
  wind_limit: 'Hypothetical wind limit (m/s)',
  wave: 'Initial significant wave height (m)',
  cap: 'Nominal storage capacity (m3)',
  rate_prev: 'Previous inflow rate (m3/h)',
  booked: 'Booked discharge volume (m3)',
  reserve: 'Reserve +2 m3 option flag',
  eta: 'Planned vessel ETA (h)',
  age: 'Hours since reference ROP (h)',
  advance: 'Advance -2 h option flag',
  wave_slope: 'Wave height trend slope (m/h)',
  diam: 'Hole diameter (in)',
  transfer_rate: 'Nominal transfer rate (m3/h)',
  route: 'Stream routing fraction',
  rop: 'Rate of penetration (m/h)',
  load: 'Drilling load fraction',
  bulk: 'Cuttings bulk multiplier',
  wind_slope: 'Wind trend slope (m/s/h)',
  wash: 'Hole enlargement multiplier',
  wave_limit: 'Hypothetical wave limit (m)',
};

export const ForecastLabPage: React.FC = () => {
  const { lastRun, schema, isStale, isBooting, bootError, retryBoot } = useScenario();
  const [selectedOption, setSelectedOption] = useState<OptionId>('baseline');
  const [shapData, setShapData] = useState<EvidenceDatasetResponse<{ feature: string; mean_abs_SHAP_h: number }> | null>(
    null
  );
  const [shapError, setShapError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .getEvidence<{ feature: string; mean_abs_SHAP_h: number }>('phase5_shap')
      .then((res) => {
        if (active) setShapData(res);
      })
      .catch((err) => {
        if (active) setShapError(err instanceof Error ? err.message : 'Failed to load SHAP reference.');
      });
    return () => {
      active = false;
    };
  }, []);

  const result = lastRun?.result ?? null;
  const activeOptionRow = useMemo(
    () => result?.options.find((o) => o.option === selectedOption) ?? result?.options[0] ?? null,
    [result, selectedOption]
  );

  const comparisonOption = useMemo<echarts.EChartsCoreOption>(() => {
    if (!activeOptionRow) return {};
    const targets = ['Blocked equiv.', 'First discharge', 'Time to full (no transfer)'];
    const physicsVals = [
      activeOptionRow.physics_blocked_h,
      activeOptionRow.physics_release_h,
      activeOptionRow.physics_full_h,
    ];
    const mlVals = [
      activeOptionRow.pure_ml_blocked_h,
      activeOptionRow.pure_ml_release_h,
      activeOptionRow.pure_ml_full_h,
    ];
    const hybridVals = [
      activeOptionRow.hybrid_blocked_h,
      activeOptionRow.hybrid_release_h,
      activeOptionRow.hybrid_full_h,
    ];

    const bandRows = [
      [0, activeOptionRow.blocked_validation_error_band_h[0], activeOptionRow.blocked_validation_error_band_h[1]],
      [1, activeOptionRow.release_validation_error_band_h[0], activeOptionRow.release_validation_error_band_h[1]],
      [2, activeOptionRow.full_validation_error_band_h[0], activeOptionRow.full_validation_error_band_h[1]],
    ];

    return {
      textStyle: BASE_TEXT_STYLE,
      grid: { left: 165, right: 32, top: 24, bottom: 42, containLabel: false },
      tooltip: {
        ...BASE_TOOLTIP,
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (items: Array<{ seriesName: string; value: number | number[] }>) => {
          const lines = items
            .map((item) => {
              if (Array.isArray(item.value)) {
                return `Physics 90th residual band: ${Number(item.value[1]).toFixed(2)} to ${Number(item.value[2]).toFixed(2)} h`;
              }
              return `${item.seriesName}: <strong>${Number(item.value).toFixed(2)} h</strong>`;
            })
            .join('<br/>');
          return `<strong>${OPTION_LABELS[activeOptionRow.option]}</strong><br/>${lines}`;
        },
      },
      xAxis: {
        ...BASE_AXIS,
        type: 'value',
        min: 0,
        max: 24,
        interval: 4,
        name: 'Hours (24 h horizon cap)',
        nameLocation: 'middle',
        nameGap: 26,
        axisLabel: { color: CHART_COLORS.inkSecondary, formatter: '{value} h' },
      },
      yAxis: {
        ...BASE_AXIS,
        type: 'category',
        data: targets,
        splitLine: { show: false },
        axisLabel: { color: CHART_COLORS.ink, fontWeight: 600, fontSize: 12 },
      },
      series: [
        {
          name: 'Physics residual band',
          type: 'custom',
          z: 1,
          renderItem: (
            _p: unknown,
            api: { value: (i: number) => number; coord: (v: [number, number]) => [number, number] }
          ) => {
            const idx = api.value(0);
            const s = api.coord([api.value(1), idx]);
            const e = api.coord([api.value(2), idx]);
            return {
              type: 'rect',
              shape: { x: s[0], y: s[1] - 20, width: Math.max(2, e[0] - s[0]), height: 40, r: 4 },
              style: { fill: 'rgba(8, 120, 138, 0.08)', stroke: 'rgba(8, 120, 138, 0.28)', lineWidth: 1 },
            };
          },
          data: bandRows,
        },
        {
          name: 'Physics',
          type: 'bar',
          barWidth: 10,
          z: 3,
          itemStyle: { color: CHART_COLORS.physics, borderRadius: [0, 4, 4, 0] },
          data: physicsVals,
          markLine: {
            symbol: ['none', 'none'],
            silent: true,
            data: [
              {
                xAxis: 24,
                lineStyle: { color: CHART_COLORS.inkMuted, type: 'dotted', width: 1.5 },
                label: {
                  show: true,
                  position: 'insideStartBottom',
                  formatter: '24 h cap',
                  color: CHART_COLORS.inkSecondary,
                  fontSize: 11,
                },
              },
            ],
          },
        },
        {
          name: 'Pure ML (research)',
          type: 'bar',
          barWidth: 10,
          z: 3,
          itemStyle: {
            color: CHART_COLORS.pureMl,
            borderRadius: [0, 4, 4, 0],
            decal: { symbol: 'rect', dashArrayX: [1, 0], dashArrayY: [2, 2], rotation: -Math.PI / 4 },
          },
          data: mlVals,
        },
        {
          name: 'Hybrid (research)',
          type: 'bar',
          barWidth: 10,
          z: 3,
          itemStyle: { color: CHART_COLORS.hybrid, borderRadius: [0, 4, 4, 0] },
          data: hybridVals,
        },
      ],
    };
  }, [activeOptionRow]);

  const shapChartOption = useMemo<echarts.EChartsCoreOption>(() => {
    if (!shapData) return {};
    const rows = [...shapData.rows].slice(0, 15).reverse();
    return {
      textStyle: BASE_TEXT_STYLE,
      grid: { left: 225, right: 32, top: 16, bottom: 40, containLabel: false },
      tooltip: {
        ...BASE_TOOLTIP,
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (items: Array<{ data: { rawKey: string; value: number; human: string } }>) => {
          const item = items[0]?.data;
          if (!item) return '';
          return `<strong>${item.human}</strong><br/>Raw key: <code>${item.rawKey}</code><br/>Global mean |SHAP|: <b>${item.value.toFixed(3)} h</b>`;
        },
      },
      xAxis: {
        ...BASE_AXIS,
        type: 'value',
        name: 'Mean |SHAP| (hours)',
        nameLocation: 'middle',
        nameGap: 24,
      },
      yAxis: {
        ...BASE_AXIS,
        type: 'category',
        data: rows.map((r) => SHAP_LABELS[r.feature] ?? r.feature),
        splitLine: { show: false },
        axisLabel: { color: CHART_COLORS.ink, fontSize: 12 },
      },
      series: [
        {
          name: 'Mean |SHAP|',
          type: 'bar',
          barWidth: 14,
          itemStyle: { color: CHART_COLORS.physics, borderRadius: [0, 4, 4, 0] },
          data: rows.map((r) => ({
            value: Number(r.mean_abs_SHAP_h),
            rawKey: r.feature,
            human: SHAP_LABELS[r.feature] ?? r.feature,
          })),
        },
      ],
    };
  }, [shapData]);

  if (isBooting && !lastRun) {
    return (
      <div className="space-y-5">
        <RouteHeading title="AI Forecast Lab" subtitle="Model comparison, support audit, and policy gate" />
        <EmptyErrorState
          variant="loading"
          title="Loading forecast audit"
          description="Evaluating active scenario through Physics, Pure ML, and Hybrid models."
        />
      </div>
    );
  }

  if (bootError && !lastRun) {
    return (
      <div className="space-y-5">
        <RouteHeading title="AI Forecast Lab" subtitle="Model comparison, support audit, and policy gate" />
        <EmptyErrorState variant="error" title="Backend unavailable" description={bootError} onRetry={retryBoot} />
      </div>
    );
  }

  if (!result || !lastRun || !schema) {
    return (
      <div className="space-y-5">
        <RouteHeading title="AI Forecast Lab" subtitle="Model comparison, support audit, and policy gate" />
        <EmptyErrorState
          variant="empty"
          title="No scenario run evaluated yet"
          description="Open Operations and click Run forecast to inspect model agreement and support bounds."
        />
      </div>
    );
  }

  const isOod = result.outside_training_marginal_range.length > 0;

  return (
    <div className="space-y-5">
      <RouteHeading
        title="AI Forecast Lab"
        subtitle="Inspect model reliability, marginal training support, locked policy gate, and global Phase 5 reference"
        actions={
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
          >
            Back to Operations
          </Link>
        }
      />

      {isStale && (
        <div
          role="status"
          className="rounded-[var(--radius-control)] border border-[#E9C98E] bg-[var(--warning-soft)] px-4 py-2.5 text-sm font-medium text-[var(--warning)]"
        >
          Viewing stale forecast from {lastRun.evaluated_at_utc}. Return to Operations to run the updated draft.
        </div>
      )}

      {/* OOD Physics fallback banner when outside support */}
      {isOod ? (
        <section
          role="region"
          aria-label="Out of training support fallback notice"
          className="rounded-[var(--radius-panel)] border border-[#E9C98E] bg-[var(--warning-soft)] p-5 text-[var(--warning)]"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div>
                <h2 className="text-base font-semibold text-[var(--ink)]">
                  Physics fallback active: AI outputs are research only
                </h2>
                <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                  {result.outside_training_marginal_range.length} input feature(s) fall outside marginal F15 training bounds:{' '}
                  <span className="font-mono-id font-semibold text-[var(--ink)]">
                    {result.outside_training_marginal_range.join(', ')}
                  </span>
                  . Policy switching and AI alert rescue are disabled by the frozen Phase 6 gate.
                </p>
              </div>
            </div>
            <StatusBadge tone="warning">research_only_outside_training_support</StatusBadge>
          </div>
          <Disclosure
            title="Inspect violating features vs training bounds"
            className="mt-3"
          >
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--line)] text-[var(--ink-muted)]">
                    <th className="py-1.5 pr-3 font-semibold">Feature</th>
                    <th className="py-1.5 pr-3 font-semibold">Raw key</th>
                    <th className="py-1.5 pr-3 font-semibold">Observed input</th>
                    <th className="py-1.5 font-semibold">F15 marginal training range</th>
                  </tr>
                </thead>
                <tbody>
                  {result.outside_training_marginal_range.map((key) => {
                    const field = schema.fields.find((f) => f.key === key);
                    const [lo, hi] = schema.locked_policy.bounds[key];
                    return (
                      <tr key={key} className="border-b border-[var(--line)] last:border-b-0">
                        <td className="py-1.5 pr-3 font-medium text-[var(--ink)]">{field?.label ?? key}</td>
                        <td className="font-mono-id py-1.5 pr-3">{key}</td>
                        <td className="tabular-nums py-1.5 pr-3 font-semibold text-[var(--danger)]">
                          {lastRun.input[key].toFixed(3)} {field?.unit ?? ''}
                        </td>
                        <td className="tabular-nums py-1.5">
                          [{lo.toFixed(3)}, {hi.toFixed(3)}] {field?.unit ?? ''}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Disclosure>
        </section>
      ) : (
        <section className="panel-surface flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--brand)]" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-[var(--ink)]">
                Inside marginal F15 training support ({result.ai_advisory_status})
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                Marginal min/max screening only; not a certified model reliability guarantee or operational clearance.
              </p>
            </div>
          </div>
          <StatusBadge tone="brand">0 / 20 range violations</StatusBadge>
        </section>
      )}

      {/* Top 3-card reliability summary (Uncalibrated score kept directly beside label) */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="panel-surface p-4">
          <p className="text-xs font-semibold text-[var(--ink-muted)]">4 h t0 Risk Alert</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusBadge tone={result.risk4.physics_alert ? 'danger' : 'neutral'}>
              Physics: {result.risk4.physics_alert ? 'ALERT' : 'Clear'}
            </StatusBadge>
            <StatusBadge tone={result.risk4.guarded_alert ? 'danger' : 'neutral'}>
              Guarded: {result.risk4.guarded_alert ? 'ALERT' : 'Clear'}
            </StatusBadge>
          </div>
          <p className="mt-2 text-xs text-[var(--ink-secondary)]">
            AI rescue used: <strong>{result.risk4.ai_rescue_used ? 'Yes' : 'No'}</strong> (rescue threshold{' '}
            {schema.locked_policy.rescue_threshold.toFixed(2)}; never cancels Physics alert).
          </p>
        </div>

        <div className="panel-surface p-4">
          <p className="text-xs font-semibold text-[var(--ink-muted)]">
            Uncalibrated model score (0 to 1, not probability)
          </p>
          <p className="tabular-nums mt-1 text-[32px] font-semibold leading-tight text-[var(--pure-ml)]">
            {formatScore(result.risk4.ai_score_uncalibrated_research)}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Raw LightGBM t0 classifier output; never interpret as calibrated failure probability or confidence %.
          </p>
        </div>

        <div className="panel-surface p-4">
          <p className="text-xs font-semibold text-[var(--ink-muted)]">Model conditional picks &amp; disagreement</p>
          <dl className="mt-2 space-y-1 text-xs">
            <div className="flex justify-between">
              <dt className="text-[var(--ink-secondary)]">Physics min cost:</dt>
              <dd className="font-semibold text-[var(--physics)]">
                {OPTION_SHORT_LABELS[result.conditional_cost_min.physics]}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--ink-secondary)]">Pure ML min cost:</dt>
              <dd className="font-semibold text-[var(--pure-ml)]">
                {OPTION_SHORT_LABELS[result.conditional_cost_min.pure_ml]}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--ink-secondary)]">Hybrid min cost:</dt>
              <dd className="font-semibold text-[var(--hybrid)]">
                {OPTION_SHORT_LABELS[result.conditional_cost_min.hybrid]}
              </dd>
            </div>
          </dl>
          <p className="mt-2 text-xs font-medium text-[var(--ink)]">
            Guarded pick: {OPTION_LABELS[result.guarded_sandbox_option]} (Switch:{' '}
            {result.ai_policy_switch ? 'Applied' : 'Not applied'})
          </p>
        </div>
      </section>

      {/* Main Radix Tabs */}
      <Tabs.Root defaultValue="comparison" className="space-y-4">
        <Tabs.List
          aria-label="AI Forecast Lab sections"
          className="inline-flex flex-wrap gap-1.5 rounded-[var(--radius-panel)] border border-[var(--line)] bg-[var(--surface)] p-1.5"
        >
          {[
            { id: 'comparison', label: 'Model comparison' },
            { id: 'support', label: 'Support & policy gate' },
            { id: 'shap', label: 'Aggregate SHAP reference' },
          ].map((tab) => (
            <Tabs.Trigger
              key={tab.id}
              value={tab.id}
              className="min-h-[40px] rounded-[var(--radius-control)] px-4 py-2 text-sm font-semibold text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] data-[state=active]:bg-[var(--brand-soft)] data-[state=active]:text-[var(--brand)]"
            >
              {tab.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <Tabs.Content value="comparison" className="space-y-5">
          <ChartFrame
            title={`Physics vs Pure ML vs Hybrid (${OPTION_LABELS[selectedOption]})`}
            caption="Horizontal comparison of predicted targets for the selected option, overlaid against Physics 90th-percentile validation residual ranges."
            sourceFootnote={`Source: Frozen Phase 6 inference run ${lastRun.run_id}. ${
              isOod ? 'Out of training support: Pure ML and Hybrid values are research-only estimates.' : 'In marginal support.'
            }`}
            option={comparisonOption}
            height={290}
            headerActions={
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Select option to plot">
                {OPTION_ORDER.map((optId) => (
                  <button
                    key={optId}
                    type="button"
                    aria-pressed={selectedOption === optId}
                    onClick={() => setSelectedOption(optId)}
                    className={`min-h-[38px] rounded-[var(--radius-control)] border px-3 py-1.5 text-xs font-semibold ${
                      selectedOption === optId
                        ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                        : 'border-[var(--control-line)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]'
                    }`}
                  >
                    {OPTION_SHORT_LABELS[optId]}
                  </button>
                ))}
              </div>
            }
            legendContent={
              <>
                <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ink)]">
                  <span className="inline-block h-2.5 w-4 rounded-sm bg-[var(--physics)]" aria-hidden="true" />
                  Physics (primary predictor)
                </span>
                <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ink)]">
                  <span className="inline-block h-2.5 w-4 rounded-sm bg-[var(--pure-ml)]" aria-hidden="true" />
                  Pure ML {isOod ? '(research only)' : ''}
                </span>
                <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ink)]">
                  <span className="inline-block h-2.5 w-4 rounded-sm bg-[var(--hybrid)]" aria-hidden="true" />
                  Hybrid {isOod ? '(research only)' : ''}
                </span>
              </>
            }
            fallbackTable={
              <table className="w-full border-collapse text-left text-xs">
                <thead className="bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Target</th>
                    <th className="px-3 py-2 font-semibold">Physics</th>
                    <th className="px-3 py-2 font-semibold">Pure ML</th>
                    <th className="px-3 py-2 font-semibold">Hybrid</th>
                    <th className="px-3 py-2 font-semibold">Physics residual band</th>
                  </tr>
                </thead>
                <tbody>
                  {activeOptionRow && (
                    <>
                      <tr className="border-t border-[var(--line)]">
                        <td className="px-3 py-2 font-medium">Time to full (no transfer)</td>
                        <td className="tabular-nums px-3 py-2">{formatHorizonHours(activeOptionRow.physics_full_h)}</td>
                        <td className="tabular-nums px-3 py-2">{formatHorizonHours(activeOptionRow.pure_ml_full_h)}</td>
                        <td className="tabular-nums px-3 py-2">{formatHorizonHours(activeOptionRow.hybrid_full_h)}</td>
                        <td className="tabular-nums px-3 py-2">
                          [{activeOptionRow.full_validation_error_band_h[0].toFixed(2)},{' '}
                          {activeOptionRow.full_validation_error_band_h[1].toFixed(2)}] h
                        </td>
                      </tr>
                      <tr className="border-t border-[var(--line)]">
                        <td className="px-3 py-2 font-medium">First simulated discharge</td>
                        <td className="tabular-nums px-3 py-2">{formatHorizonHours(activeOptionRow.physics_release_h)}</td>
                        <td className="tabular-nums px-3 py-2">{formatHorizonHours(activeOptionRow.pure_ml_release_h)}</td>
                        <td className="tabular-nums px-3 py-2">{formatHorizonHours(activeOptionRow.hybrid_release_h)}</td>
                        <td className="tabular-nums px-3 py-2">
                          [{activeOptionRow.release_validation_error_band_h[0].toFixed(2)},{' '}
                          {activeOptionRow.release_validation_error_band_h[1].toFixed(2)}] h
                        </td>
                      </tr>
                      <tr className="border-t border-[var(--line)]">
                        <td className="px-3 py-2 font-medium">Blocked inflow equivalent</td>
                        <td className="tabular-nums px-3 py-2">{activeOptionRow.physics_blocked_h.toFixed(2)} h</td>
                        <td className="tabular-nums px-3 py-2">{activeOptionRow.pure_ml_blocked_h.toFixed(2)} h</td>
                        <td className="tabular-nums px-3 py-2">{activeOptionRow.hybrid_blocked_h.toFixed(2)} h</td>
                        <td className="tabular-nums px-3 py-2">
                          [{activeOptionRow.blocked_validation_error_band_h[0].toFixed(2)},{' '}
                          {activeOptionRow.blocked_validation_error_band_h[1].toFixed(2)}] h
                        </td>
                      </tr>
                    </>
                  )}
                </tbody>
              </table>
            }
          />

          <section className="panel-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-[var(--ink)]">All 4 options: raw model output matrix</h2>
              {isOod && <StatusBadge tone="warning">Pure ML &amp; Hybrid columns: Research only (OOD)</StatusBadge>}
            </div>
            <div className="mt-4 overflow-x-auto rounded-[var(--radius-control)] border border-[var(--line)]">
              <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                <thead className="bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">Option</th>
                    <th className="px-3 py-2.5 font-semibold">Physics full / rel / blk</th>
                    <th className="px-3 py-2.5 font-semibold">Pure ML full / rel / blk</th>
                    <th className="px-3 py-2.5 font-semibold">Hybrid full / rel / blk</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Physics Cost</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Pure ML Cost</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Hybrid Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {result.options.map((opt) => (
                    <tr key={opt.option} className="border-t border-[var(--line)]">
                      <td className="px-3 py-2.5 font-semibold text-[var(--ink)]">{OPTION_LABELS[opt.option]}</td>
                      <td className="tabular-nums px-3 py-2.5">
                        {opt.physics_full_h.toFixed(2)} / {opt.physics_release_h.toFixed(2)} /{' '}
                        {opt.physics_blocked_h.toFixed(2)} h
                      </td>
                      <td className="tabular-nums px-3 py-2.5 text-[var(--pure-ml)]">
                        {opt.pure_ml_full_h.toFixed(2)} / {opt.pure_ml_release_h.toFixed(2)} /{' '}
                        {opt.pure_ml_blocked_h.toFixed(2)} h
                      </td>
                      <td className="tabular-nums px-3 py-2.5 text-[var(--hybrid)]">
                        {opt.hybrid_full_h.toFixed(2)} / {opt.hybrid_release_h.toFixed(2)} /{' '}
                        {opt.hybrid_blocked_h.toFixed(2)} h
                      </td>
                      <td className="tabular-nums px-3 py-2.5 text-right font-semibold">
                        {opt.physics_cost_proxy_million.toFixed(2)} M
                      </td>
                      <td className="tabular-nums px-3 py-2.5 text-right">
                        {opt.pure_ml_cost_proxy_million.toFixed(2)} M
                      </td>
                      <td className="tabular-nums px-3 py-2.5 text-right">
                        {opt.hybrid_cost_proxy_million.toFixed(2)} M
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </Tabs.Content>

        <Tabs.Content value="support" className="space-y-5">
          <section className="panel-surface p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-[var(--ink)]">Locked Phase 6 policy gate conditions</h2>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Policy parameters frozen in <span className="font-mono-id">engine/locked_policy.json</span>. Switching from Physics occurs only when all checks pass.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="subtle-surface p-3 text-xs">
                <p className="text-[var(--ink-muted)]">1. Marginal support check</p>
                <p className="mt-1 font-semibold text-[var(--ink)]">
                  {isOod ? `FAILED (${result.outside_training_marginal_range.length} violations)` : 'PASSED (20/20 inside)'}
                </p>
              </div>
              <div className="subtle-surface p-3 text-xs">
                <p className="text-[var(--ink-muted)]">2. Pure ML &amp; Hybrid agreement</p>
                <p className="mt-1 font-semibold text-[var(--ink)]">
                  {result.conditional_cost_min.pure_ml === result.conditional_cost_min.hybrid &&
                  result.conditional_cost_min.pure_ml !== result.conditional_cost_min.physics
                    ? `Agree on ${OPTION_SHORT_LABELS[result.conditional_cost_min.pure_ml]}`
                    : 'No switch consensus'}
                </p>
              </div>
              <div className="subtle-surface p-3 text-xs">
                <p className="text-[var(--ink-muted)]">3. Locked margin / allowance</p>
                <p className="tabular-nums mt-1 font-semibold text-[var(--ink)]">
                  Margin &gt;= {schema.locked_policy.margin_million.toFixed(2)} M · Allow &lt;={' '}
                  {schema.locked_policy.allow_physics_disadvantage_million.toFixed(2)} M
                </p>
              </div>
              <div className="subtle-surface p-3 text-xs">
                <p className="text-[var(--ink-muted)]">4. Policy switch outcome</p>
                <p className="mt-1 font-semibold text-[var(--brand)]">
                  {result.ai_policy_switch ? 'Switched to AI pick' : 'Physics retained'}
                </p>
              </div>
            </div>

            <h3 className="mt-6 text-sm font-semibold text-[var(--ink)]">
              20-feature marginal training range audit
            </h3>
            <div className="mt-2 overflow-x-auto rounded-[var(--radius-control)] border border-[var(--line)]">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Feature</th>
                    <th className="px-3 py-2 font-semibold">Raw key</th>
                    <th className="px-3 py-2 text-right font-semibold">Input value</th>
                    <th className="px-3 py-2 text-right font-semibold">Training min</th>
                    <th className="px-3 py-2 text-right font-semibold">Training max</th>
                    <th className="px-3 py-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {schema.fields.map((field) => {
                    const val = lastRun.input[field.key];
                    const violated = result.outside_training_marginal_range.includes(field.key);
                    return (
                      <tr
                        key={field.key}
                        className={`border-t border-[var(--line)] ${violated ? 'bg-[var(--warning-soft)]/60' : ''}`}
                      >
                        <td className="px-3 py-2 font-medium text-[var(--ink)]">{field.label}</td>
                        <td className="font-mono-id px-3 py-2 text-[var(--ink-secondary)]">{field.key}</td>
                        <td className="tabular-nums px-3 py-2 text-right font-semibold">{val.toFixed(4)}</td>
                        <td className="tabular-nums px-3 py-2 text-right">{field.training_min.toFixed(4)}</td>
                        <td className="tabular-nums px-3 py-2 text-right">{field.training_max.toFixed(4)}</td>
                        <td className="px-3 py-2">
                          <StatusBadge tone={violated ? 'warning' : 'neutral'}>
                            {violated ? 'Out of range' : 'In range'}
                          </StatusBadge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </Tabs.Content>

        <Tabs.Content value="shap" className="space-y-4">
          <div
            role="note"
            className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[#B7DDE3] bg-[var(--brand-soft)] px-4 py-3 text-xs text-[var(--brand)]"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              <strong>Global Phase 5 aggregate reference only:</strong> mean |SHAP| values below come from{' '}
              <span className="font-mono-id">evidence/phase5/shap_importance.csv</span> across the Phase 5 test set. They do not represent per-run attribution for the current scenario.
            </span>
          </div>

          {shapError && (
            <EmptyErrorState variant="error" title="Could not load SHAP reference" description={shapError} />
          )}

          {shapData && (
            <ChartFrame
              title="Phase 5 global feature importance (top 15 by mean |SHAP|)"
              caption="Magnitude of global LightGBM contribution in hours across Phase 5 synthetic evaluation."
              sourceFootnote="Source: evidence/phase5/shap_importance.csv (22 model features, unit: mean |SHAP| hours)."
              option={shapChartOption}
              height={420}
              fallbackTable={
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Feature</th>
                      <th className="px-3 py-2 font-semibold">Raw key</th>
                      <th className="px-3 py-2 text-right font-semibold">Mean |SHAP| (h)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shapData.rows.map((r) => (
                      <tr key={r.feature} className="border-t border-[var(--line)]">
                        <td className="px-3 py-2 font-medium">{SHAP_LABELS[r.feature] ?? r.feature}</td>
                        <td className="font-mono-id px-3 py-2">{r.feature}</td>
                        <td className="tabular-nums px-3 py-2 text-right">{Number(r.mean_abs_SHAP_h).toFixed(4)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              }
            />
          )}
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
};
