import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import * as Tabs from '@radix-ui/react-tabs';
import type * as echarts from 'echarts';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { useScenario } from '../context/ScenarioContext';
import { api } from '../lib/api';
import { BASE_AXIS, BASE_TEXT_STYLE, BASE_TOOLTIP, CHART_COLORS } from '../lib/chartTheme';
import {
  formatAlertState,
  formatHorizonHours,
  formatScore,
  formatUtcTimestamp,
  OPTION_LABELS,
  OPTION_SHORT_LABELS,
  RESIDUAL_RANGE_NOTE,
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
  advance: 'Advance option flag (ETA -2 h)',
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
      animation: false,
      textStyle: BASE_TEXT_STYLE,
      grid: { left: 170, right: 32, top: 24, bottom: 42, containLabel: false },
      tooltip: {
        ...BASE_TOOLTIP,
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (items: Array<{ axisValue?: string; seriesName: string; value: number | number[] }>) => {
          const targetLabel = items[0]?.axisValue ?? '';
          const isCensoredTarget = targetLabel !== 'Blocked equiv.';
          const lines = items
            .map((item) => {
              if (Array.isArray(item.value)) {
                return `Physics 90th synth. residual range (not CI): ${Number(item.value[1]).toFixed(2)} to ${Number(item.value[2]).toFixed(2)} h`;
              }
              const formatted = formatHorizonHours(Number(item.value), isCensoredTarget);
              return `${item.seriesName}: <strong>${formatted}</strong>`;
            })
            .join('<br/>');
          return `<strong>${OPTION_LABELS[activeOptionRow.option]} · ${targetLabel}</strong><br/>${lines}`;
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
        axisLabel: { color: CHART_COLORS.inkSecondary, fontSize: 12, formatter: '{value} h' },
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
          name: 'Physics residual range',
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
          name: 'Physics (primary)',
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
                  fontSize: 12,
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
      animation: false,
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
      <div className="space-y-3.5">
        <RouteHeading title="AI Forecast Lab" subtitle="Active model, support screening, disagreement, and evidence" />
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
      <div className="space-y-3.5">
        <RouteHeading title="AI Forecast Lab" subtitle="Active model, support screening, disagreement, and evidence" />
        <EmptyErrorState variant="error" title="Backend unavailable" description={bootError} onRetry={retryBoot} />
      </div>
    );
  }

  if (!result || !lastRun || !schema) {
    return (
      <div className="space-y-3.5">
        <RouteHeading title="AI Forecast Lab" subtitle="Active model, support screening, disagreement, and evidence" />
        <EmptyErrorState
          variant="empty"
          title="No scenario run evaluated yet"
          description="Open Operations and click Run forecast to inspect model agreement and support bounds."
        />
      </div>
    );
  }

  const isOod = result.outside_training_marginal_range.length > 0;
  const activeModelLabel = result.ai_policy_switch
    ? 'AI policy switch applied (Pure ML & Hybrid consensus)'
    : 'Physics discrete simulator (primary predictor)';
  const hasDisagreement =
    result.conditional_cost_min.pure_ml !== result.conditional_cost_min.physics ||
    result.conditional_cost_min.hybrid !== result.conditional_cost_min.physics;

  return (
    <div className="space-y-3.5">
      <RouteHeading
        title="AI Forecast Lab"
        subtitle="Active model selection, marginal support screening, model disagreement, and benchmark evidence"
        actions={
          <Link
            to="/"
            className="inline-flex min-h-[40px] items-center rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] px-4 py-1.5 text-[14px] font-semibold text-[var(--ink)] hover:border-[var(--control-line)] hover:bg-[var(--surface-subtle)]"
          >
            Back to Operations
          </Link>
        }
      />

      {isStale && (
        <div
          role="status"
          className="rounded-[var(--radius-control)] border border-[var(--warning-line)] bg-[var(--warning-soft)] px-4 py-2.5 text-[14px] font-medium text-[var(--warning)]"
        >
          Viewing stale forecast from {formatUtcTimestamp(lastRun.evaluated_at_utc)}. Return to Operations to run the updated draft.
        </div>
      )}

      {/* 1. Active model & support status */}
      {isOod ? (
        <section
          role="region"
          aria-label="Out of training support fallback notice"
          className="rounded-[var(--radius-panel)] border border-[var(--warning-line)] bg-[var(--warning-soft)] p-4 sm:p-5 text-[var(--ink)]"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--warning)]" aria-hidden="true" />
              <div>
                <h2 className="text-[17px] sm:text-[18px] font-semibold text-[var(--ink)]">
                  Physics fallback active: AI outputs are research only
                </h2>
                <p className="mt-1 text-[14px] text-[var(--ink-secondary)]">
                  {result.outside_training_marginal_range.length} input feature(s) exceed F15 marginal min/max training bounds:{' '}
                  <span className="font-mono-id font-semibold text-[var(--ink)]">
                    {result.outside_training_marginal_range.join(', ')}
                  </span>
                  . Policy switching and AI rescue are locked out; marginal range screening is a heuristic check, not validated OOD detection.
                </p>
              </div>
            </div>
            <span className="font-mono-id rounded-[var(--radius-badge)] border border-[var(--warning-line)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--warning)]">
              {result.ai_advisory_status}
            </span>
          </div>

          <Disclosure title="Inspect violating features vs F15 marginal bounds" className="mt-3">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13px]">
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
        <section className="panel-surface flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--brand)]" aria-hidden="true" />
            <div>
              <h2 className="text-[17px] sm:text-[18px] font-semibold text-[var(--ink)]">
                Active predictor: {activeModelLabel} · Inside F15 marginal bounds
              </h2>
              <p className="mt-0.5 text-[14px] text-[var(--ink-secondary)]">
                0 / 20 marginal range violations (<span className="font-mono-id">{result.ai_advisory_status}</span>). Marginal screening is not validated OOD detection or operational authorization; Actual remains HOLD.
              </p>
            </div>
          </div>
          <StatusBadge tone="brand">0 / 20 range violations</StatusBadge>
        </section>
      )}

      {/* 2. Why it was chosen: unified hairline decks without nested cards */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="panel-surface overflow-hidden lg:col-span-7">
          <div className="panel-head-strip flex flex-wrap items-start justify-between gap-2 px-4 py-3">
            <div>
              <p className="text-xs font-semibold text-[var(--ink-muted)]">Why this model &amp; alert state were chosen</p>
              <h3 className="mt-0.5 text-[17px] font-semibold text-[var(--ink)]">{activeModelLabel}</h3>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge tone={result.risk4.physics_alert ? 'danger' : 'neutral'}>
                Physics: {formatAlertState(result.risk4.physics_alert)}
              </StatusBadge>
              <StatusBadge tone={result.risk4.guarded_alert ? 'danger' : 'neutral'}>
                Guarded: {formatAlertState(result.risk4.guarded_alert)}
              </StatusBadge>
            </div>
          </div>

          <div className="grid grid-cols-1 divide-y divide-[var(--line)] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
            <div className="p-4 text-[14px]">
              <p className="font-semibold text-[var(--ink)]">Policy gate &amp; rescue summary</p>
              <p className="mt-1 text-[13.5px] text-[var(--ink-secondary)]">
                Guarded option:{' '}
                <strong className="text-[var(--brand)]">{OPTION_LABELS[result.guarded_sandbox_option]}</strong>.{' '}
                {result.ai_policy_switch
                  ? 'All four locked policy checks passed.'
                  : isOod
                    ? 'Locked out because inputs fall outside F15 marginal bounds.'
                    : 'Physics selection retained by locked Phase 6 gate.'}
              </p>
              <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
                AI rescue used: <strong>{result.risk4.ai_rescue_used ? 'Yes' : 'No'}</strong> · &quot;No 4 h alert&quot; never implies operational clearance or no risk beyond 4 h.
              </p>
            </div>

            <div className="p-4 text-[14px]">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-semibold text-[var(--ink)]">Uncalibrated model score</span>
                <span className="tabular-nums text-[22px] font-semibold text-[var(--pure-ml)]">
                  {formatScore(result.risk4.ai_score_uncalibrated_research)}
                </span>
              </div>
              <p className="mt-1 text-[13.5px] text-[var(--ink-secondary)]">
                Raw LightGBM t0 classifier output (research only; not probability or confidence %).
              </p>
              <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
                Frozen thresholds: rescue {schema.locked_policy.rescue_threshold.toFixed(2)}, balanced{' '}
                {schema.locked_policy.balanced_threshold.toFixed(3)} (never cancels Physics alert).
              </p>
            </div>
          </div>
        </div>

        <div className="panel-surface overflow-hidden lg:col-span-5">
          <div className="panel-head-strip flex items-center justify-between gap-2 px-4 py-3">
            <div>
              <p className="text-xs font-semibold text-[var(--ink-muted)]">Model disagreement (conditional min cost)</p>
              <h3 className="mt-0.5 text-[17px] font-semibold text-[var(--ink)]">
                {hasDisagreement ? 'Models disagree on lowest proxy cost' : 'All three models pick the same option'}
              </h3>
            </div>
            {isOod && <StatusBadge tone="warning">AI research only</StatusBadge>}
          </div>
          <div className="p-4">
            <dl className="env-dl">
              <div>
                <dt>Physics (primary predictor)</dt>
                <dd className="text-[var(--physics)]">{OPTION_LABELS[result.conditional_cost_min.physics]}</dd>
              </div>
              <div>
                <dt>Pure ML (research only)</dt>
                <dd className="text-[var(--pure-ml)]">{OPTION_LABELS[result.conditional_cost_min.pure_ml]}</dd>
              </div>
              <div>
                <dt>Hybrid (research only)</dt>
                <dd className="text-[var(--hybrid)]">{OPTION_LABELS[result.conditional_cost_min.hybrid]}</dd>
              </div>
            </dl>
            <p className="mt-3 border-t border-[var(--line)] pt-2 text-xs text-[var(--ink-muted)]">
              Policy switch: <strong>{result.ai_policy_switch ? 'Applied' : 'Not applied'}</strong> · Actual decision remains HOLD.
            </p>
          </div>
        </div>
      </section>

      {/* 3 & 4. Comparison & Evidence Tabs */}
      <Tabs.Root defaultValue="comparison" className="space-y-3.5">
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
              className="min-h-[40px] rounded-[var(--radius-control)] px-4 py-2 text-[14px] font-semibold text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] data-[state=active]:bg-[var(--brand-soft)] data-[state=active]:text-[var(--brand)]"
            >
              {tab.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <Tabs.Content value="comparison" className="space-y-3.5">
          <ChartFrame
            title={`Physics vs Pure ML vs Hybrid (${OPTION_LABELS[selectedOption]})`}
            caption={`Predicted targets for the selected option overlaid against Physics ${RESIDUAL_RANGE_NOTE}.`}
            sourceFootnote={`Source: Frozen Phase 6 inference run ${lastRun.run_id}. ${
              isOod ? 'Out of training support: Pure ML and Hybrid values are research-only estimates.' : 'Inside F15 marginal bounds.'
            }`}
            option={comparisonOption}
            height={275}
            headerActions={
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Select option to plot">
                {OPTION_ORDER.map((optId) => (
                  <button
                    key={optId}
                    type="button"
                    aria-pressed={selectedOption === optId}
                    onClick={() => setSelectedOption(optId)}
                    className={`min-h-[36px] rounded-[var(--radius-control)] border px-3 py-1 text-xs font-semibold ${
                      selectedOption === optId
                        ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                        : 'border-[var(--line-strong)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]'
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
                  Pure ML (research only)
                </span>
                <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ink)]">
                  <span className="inline-block h-2.5 w-4 rounded-sm bg-[var(--hybrid)]" aria-hidden="true" />
                  Hybrid (research only)
                </span>
                <span className="inline-flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
                  <span
                    className="inline-block h-3 w-5 rounded border border-[rgba(8,120,138,0.28)] bg-[rgba(8,120,138,0.08)]"
                    aria-hidden="true"
                  />
                  Physics {RESIDUAL_RANGE_NOTE}
                </span>
              </>
            }
            fallbackTable={
              <table className="w-full border-collapse text-left text-[13px]">
                <thead className="bg-[var(--surface-head)] text-[var(--ink-secondary)]">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Target</th>
                    <th className="px-3 py-2 font-semibold">Physics</th>
                    <th className="px-3 py-2 font-semibold">Pure ML (research)</th>
                    <th className="px-3 py-2 font-semibold">Hybrid (research)</th>
                    <th className="px-3 py-2 font-semibold">Physics synth. residual range</th>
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

          <section className="panel-surface p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[17px] sm:text-[18px] font-semibold text-[var(--ink)]">
                  All 4 options: raw model output matrix
                </h2>
                <p className="mt-0.5 text-[14px] text-[var(--ink-secondary)]">
                  Targets at 24.00 h are explicitly labelled (capped). Costs are illustrative proxies only.
                </p>
              </div>
              {isOod && <StatusBadge tone="warning">Pure ML &amp; Hybrid columns: Research only (OOD)</StatusBadge>}
            </div>
            <div className="mt-3 overflow-x-auto rounded-[var(--radius-control)] border border-[var(--line)]">
              <table className="w-full min-w-[820px] border-collapse text-left text-[13px]">
                <thead className="bg-[var(--surface-head)] text-[var(--ink-secondary)]">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">Option</th>
                    <th className="px-3 py-2.5 font-semibold">Physics (full / release / blocked)</th>
                    <th className="px-3 py-2.5 font-semibold">Pure ML (research)</th>
                    <th className="px-3 py-2.5 font-semibold">Hybrid (research)</th>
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
                        {formatHorizonHours(opt.physics_full_h)} / {formatHorizonHours(opt.physics_release_h)} /{' '}
                        {opt.physics_blocked_h.toFixed(2)} h
                      </td>
                      <td className="tabular-nums px-3 py-2.5 text-[var(--pure-ml)]">
                        {formatHorizonHours(opt.pure_ml_full_h)} / {formatHorizonHours(opt.pure_ml_release_h)} /{' '}
                        {opt.pure_ml_blocked_h.toFixed(2)} h
                      </td>
                      <td className="tabular-nums px-3 py-2.5 text-[var(--hybrid)]">
                        {formatHorizonHours(opt.hybrid_full_h)} / {formatHorizonHours(opt.hybrid_release_h)} /{' '}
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

        <Tabs.Content value="support" className="space-y-3.5">
          <section className="panel-surface p-4 sm:p-5">
            <h2 className="text-[17px] sm:text-[18px] font-semibold text-[var(--ink)]">
              Locked Phase 6 policy gate conditions
            </h2>
            <p className="mt-1 text-[14px] text-[var(--ink-secondary)]">
              Policy parameters frozen in <span className="font-mono-id">engine/locked_policy.json</span>. Switching from Physics occurs only when all checks pass.
            </p>
            <div className="mt-3.5 grid grid-cols-1 divide-y divide-[var(--line)] rounded-[var(--radius-control)] border border-[var(--line)] bg-[var(--surface-subtle)] sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
              <div className="p-3 text-[13px]">
                <p className="text-xs font-semibold text-[var(--ink-muted)]">1. Marginal support check</p>
                <p className="mt-1 font-semibold text-[var(--ink)]">
                  {isOod ? `FAILED (${result.outside_training_marginal_range.length} violations)` : 'PASSED (20/20 inside)'}
                </p>
              </div>
              <div className="p-3 text-[13px]">
                <p className="text-xs font-semibold text-[var(--ink-muted)]">2. Pure ML &amp; Hybrid agreement</p>
                <p className="mt-1 font-semibold text-[var(--ink)]">
                  {result.conditional_cost_min.pure_ml === result.conditional_cost_min.hybrid &&
                  result.conditional_cost_min.pure_ml !== result.conditional_cost_min.physics
                    ? `Agree on ${OPTION_SHORT_LABELS[result.conditional_cost_min.pure_ml]}`
                    : 'No switch consensus'}
                </p>
              </div>
              <div className="p-3 text-[13px]">
                <p className="text-xs font-semibold text-[var(--ink-muted)]">3. Locked margin / allowance</p>
                <p className="tabular-nums mt-1 font-semibold text-[var(--ink)]">
                  Margin &gt;= {schema.locked_policy.margin_million.toFixed(2)} M · Allow &lt;={' '}
                  {schema.locked_policy.allow_physics_disadvantage_million.toFixed(2)} M
                </p>
              </div>
              <div className="p-3 text-[13px]">
                <p className="text-xs font-semibold text-[var(--ink-muted)]">4. Policy switch outcome</p>
                <p className="mt-1 font-semibold text-[var(--brand)]">
                  {result.ai_policy_switch ? 'Switched to AI pick' : 'Physics retained'}
                </p>
              </div>
            </div>

            <h3 className="mt-5 text-[15px] font-semibold text-[var(--ink)]">
              20-feature marginal training range audit
            </h3>
            <div className="mt-2 overflow-x-auto rounded-[var(--radius-control)] border border-[var(--line)]">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead className="bg-[var(--surface-head)] text-[var(--ink-secondary)]">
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

        <Tabs.Content value="shap" className="space-y-3.5">
          <div
            role="note"
            className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[var(--brand-line)] bg-[var(--brand-soft)] px-4 py-3 text-[13px] text-[var(--brand)]"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              <strong>Global Phase 5 aggregate reference only:</strong> mean |SHAP| values below come from{' '}
              <span className="font-mono-id">evidence/phase5/shap_importance.csv</span> across the Phase 5 test set. This is not a per-run explanation for the current scenario, and no per-run attribution is fabricated.
            </span>
          </div>

          {shapError && (
            <EmptyErrorState variant="error" title="Could not load SHAP reference" description={shapError} />
          )}

          {shapData && (
            <ChartFrame
              title="Phase 5 global feature importance (top 15 by mean |SHAP|)"
              caption="Aggregate LightGBM feature contribution magnitude in hours across the Phase 5 synthetic evaluation set."
              sourceFootnote="Source: evidence/phase5/shap_importance.csv (22 model features, unit: mean |SHAP| hours)."
              option={shapChartOption}
              height={400}
              fallbackTable={
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead className="bg-[var(--surface-head)] text-[var(--ink-secondary)]">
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
