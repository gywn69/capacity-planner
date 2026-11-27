import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import * as Tabs from '@radix-ui/react-tabs';
import type * as echarts from 'echarts';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { useScenario } from '../context/ScenarioContext';
import { BASE_AXIS, BASE_TEXT_STYLE, BASE_TOOLTIP, CHART_COLORS } from '../lib/chartTheme';
import { exportCsvSnapshot, exportJsonSnapshot } from '../lib/exportSnapshot';
import {
  formatHorizonHours,
  formatSignedDelta,
  formatUtcTimestamp,
  OPTION_LABELS,
  OPTION_SHORT_LABELS,
} from '../lib/format';
import type { HsseStatus, OptionId } from '../types/api';
import { ChartFrame } from '../components/ui/ChartFrame';
import { EmptyErrorState } from '../components/ui/EmptyErrorState';
import { RouteHeading } from '../components/ui/RouteHeading';
import { StatusBadge } from '../components/ui/StatusBadge';

const DISPLAY_ORDER: OptionId[] = ['baseline', 'advance_2h', 'reserve_2m3', 'combined'];

export const DecisionsPage: React.FC = () => {
  const {
    health,
    schema,
    draftParams,
    lastRun,
    isStale,
    isBooting,
    bootError,
    retryBoot,
    sensitivity,
    setSensitivity,
    resetSensitivity,
    hsseChecklist,
    setCriterionStatus,
    resetHsseChecklist,
  } = useScenario();

  const [expandedOpt, setExpandedOpt] = useState<Record<string, boolean>>({});
  const [exportConfirmation, setExportConfirmation] = useState<string | null>(null);

  const result = lastRun?.result ?? null;

  const frozenRows = useMemo(() => {
    if (!result) return [];
    const baseline = result.options.find((o) => o.option === 'baseline') ?? result.options[0];
    const ordered = DISPLAY_ORDER.map((id) => result.options.find((o) => o.option === id)).filter(
      (x): x is NonNullable<typeof x> => Boolean(x)
    );

    return ordered.map((opt) => {
      const isBaseline = opt.option === 'baseline';
      const deltaCost = isBaseline ? 0 : opt.physics_cost_proxy_million - baseline.physics_cost_proxy_million;
      const deltaCo2 = isBaseline ? 0 : opt.physics_co2_proxy_kg - baseline.physics_co2_proxy_kg;
      // Strict Pareto check: equal vectors do NOT strictly dominate
      const dominated = ordered.some(
        (other) =>
          other.option !== opt.option &&
          other.physics_cost_proxy_million <= opt.physics_cost_proxy_million + 1e-9 &&
          other.physics_co2_proxy_kg <= opt.physics_co2_proxy_kg + 1e-9 &&
          (other.physics_cost_proxy_million < opt.physics_cost_proxy_million - 1e-9 ||
            other.physics_co2_proxy_kg < opt.physics_co2_proxy_kg - 1e-9)
      );
      return {
        ...opt,
        deltaCost,
        deltaCo2,
        paretoNonDominated: !dominated,
      };
    });
  }, [result]);

  const sensitivityRows = useMemo(() => {
    if (!result) return [];
    const computed = DISPLAY_ORDER.map((optId) => {
      const opt = result.options.find((o) => o.option === optId)!;
      const respCost = sensitivity.optionCosts[optId];
      const respFuel = sensitivity.optionFuels[optId];
      const costMillion = sensitivity.blockedCostMillionPerH * opt.physics_blocked_h + respCost;
      const co2Kg = sensitivity.co2KgPerL * (sensitivity.blockedFuelLPerH * opt.physics_blocked_h + respFuel);
      return {
        option: optId,
        blockedH: opt.physics_blocked_h,
        respCost,
        respFuel,
        costMillion,
        co2Kg,
      };
    });
    const base = computed.find((r) => r.option === 'baseline') ?? computed[0];
    const minCost = Math.min(...computed.map((r) => r.costMillion));
    return computed.map((r) => ({
      ...r,
      deltaCost: r.option === 'baseline' ? 0 : r.costMillion - base.costMillion,
      deltaCo2: r.option === 'baseline' ? 0 : r.co2Kg - base.co2Kg,
      isLowestCost: Math.abs(r.costMillion - minCost) < 1e-9,
    }));
  }, [result, sensitivity]);

  const paretoOption = useMemo<echarts.EChartsCoreOption>(() => {
    if (frozenRows.length === 0) return {};
    const points = frozenRows.map((r) => ({
      value: [r.physics_cost_proxy_million, r.physics_co2_proxy_kg],
      option: r.option,
      deltaCost: r.deltaCost,
      deltaCo2: r.deltaCo2,
      paretoNonDominated: r.paretoNonDominated,
      isGuarded: r.option === result?.guarded_sandbox_option,
    }));

    const frontier = [...points]
      .filter((p) => p.paretoNonDominated)
      .sort((a, b) => a.value[0] - b.value[0])
      .map((p) => p.value);

    return {
      textStyle: BASE_TEXT_STYLE,
      grid: { left: 72, right: 32, top: 34, bottom: 48 },
      tooltip: {
        ...BASE_TOOLTIP,
        trigger: 'item',
        formatter: (raw: {
          data?: {
            option: OptionId;
            value: [number, number];
            deltaCost: number;
            deltaCo2: number;
            paretoNonDominated: boolean;
            isGuarded: boolean;
          };
        }) => {
          const d = raw.data;
          if (!d) return '';
          return `<strong>${OPTION_LABELS[d.option]}</strong>${d.isGuarded ? ' (Guarded pick)' : ''}<br/>Proxy Cost: <b>${d.value[0].toFixed(2)} M IDR</b> (Delta ${formatSignedDelta(d.deltaCost, 2, 'M IDR')})<br/>Proxy CO2: <b>${d.value[1].toFixed(1)} kg</b> (Delta ${formatSignedDelta(d.deltaCo2, 1, 'kg')})<br/>Pareto non-dominated: ${d.paretoNonDominated ? 'Yes' : 'No'}<br/><span style="color:#A12A35">Actual status: HOLD</span>`;
        },
      },
      xAxis: {
        ...BASE_AXIS,
        type: 'value',
        scale: true,
        name: 'Proxy Cost (M IDR · zoomed non-zero axis)',
        nameLocation: 'middle',
        nameGap: 30,
      },
      yAxis: {
        ...BASE_AXIS,
        type: 'value',
        scale: true,
        name: 'Proxy CO2 (kg · zoomed)',
        nameLocation: 'middle',
        nameGap: 52,
      },
      series: [
        ...(frontier.length > 1
          ? [
              {
                name: 'Pareto frontier',
                type: 'line',
                lineStyle: { color: CHART_COLORS.brand, type: 'dashed', width: 1.5 },
                symbol: 'none',
                silent: true,
                data: frontier,
              },
            ]
          : []),
        {
          name: 'Options',
          type: 'scatter',
          symbolSize: (_val: unknown, params: { data?: { isGuarded?: boolean } }) =>
            params?.data?.isGuarded ? 16 : 12,
          label: {
            show: true,
            position: 'top',
            formatter: (p: { data?: { option?: OptionId } }) =>
              p.data?.option ? OPTION_SHORT_LABELS[p.data.option] : '',
            fontSize: 11,
            fontWeight: 600,
            color: CHART_COLORS.ink,
          },
          labelLayout: { hideOverlap: true },
          data: points.map((p) => ({
            ...p,
            itemStyle: {
              color: p.isGuarded
                ? CHART_COLORS.brand
                : p.paretoNonDominated
                  ? CHART_COLORS.hybrid
                  : CHART_COLORS.inkMuted,
              borderColor: '#FFFFFF',
              borderWidth: 2,
            },
          })),
        },
      ],
    };
  }, [frozenRows, result]);

  const hsseCounts = useMemo(() => {
    const fulfilled = hsseChecklist.filter((c) => c.status === 'fulfilled').length;
    const notFulfilled = hsseChecklist.filter((c) => c.status === 'not_fulfilled').length;
    const unknown = hsseChecklist.filter((c) => c.status === 'unknown').length;
    return { fulfilled, notFulfilled, unknown, total: hsseChecklist.length };
  }, [hsseChecklist]);

  const handleExport = (kind: 'json' | 'csv') => {
    if (!lastRun || !schema) return;
    const ctx = {
      lastRun,
      draftParams,
      isStale,
      health,
      sensitivity,
      hsseChecklist,
      assumptions: schema.assumptions,
    };
    const filename = kind === 'json' ? exportJsonSnapshot(ctx) : exportCsvSnapshot(ctx);
    setExportConfirmation(`Exported ${filename}${isStale ? ' (labelled stale)' : ''}.`);
  };

  if (isBooting && !lastRun) {
    return (
      <div className="space-y-5">
        <RouteHeading title="Decisions & HSSE" subtitle="Frozen four-option comparison, sensitivity, and HSSE hold" />
        <EmptyErrorState
          variant="loading"
          title="Loading decision comparison"
          description="Evaluating active scenario options through the frozen Phase 6 policy."
        />
      </div>
    );
  }

  if (bootError && !lastRun) {
    return (
      <div className="space-y-5">
        <RouteHeading title="Decisions & HSSE" subtitle="Frozen four-option comparison, sensitivity, and HSSE hold" />
        <EmptyErrorState variant="error" title="Backend unavailable" description={bootError} onRetry={retryBoot} />
      </div>
    );
  }

  if (!result || !lastRun) {
    return (
      <div className="space-y-5">
        <RouteHeading title="Decisions & HSSE" subtitle="Frozen four-option comparison, sensitivity, and HSSE hold" />
        <EmptyErrorState
          variant="empty"
          title="No forecast available"
          description="Open Operations and execute Run forecast to compare the four options."
        />
      </div>
    );
  }

  const guardedRow = frozenRows.find((r) => r.option === result.guarded_sandbox_option) ?? frozenRows[0];
  const hasDisagreement =
    result.conditional_cost_min.pure_ml !== result.conditional_cost_min.physics ||
    result.conditional_cost_min.hybrid !== result.conditional_cost_min.physics;

  return (
    <div className="space-y-5">
      <RouteHeading
        title="Decisions & HSSE"
        subtitle="Frozen proxy option ranking, separate economic sensitivity, hypothetical HSSE checklist, and snapshot export"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleExport('json')}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-control)] bg-[var(--brand)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--brand-hover)]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              onClick={() => handleExport('csv')}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          </div>
        }
      />

      {exportConfirmation && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-control)] border border-[#B4DEC6] bg-[var(--success-soft)] px-4 py-2.5 text-xs font-medium text-[var(--success)]"
        >
          <span>{exportConfirmation}</span>
          <button
            type="button"
            onClick={() => setExportConfirmation(null)}
            className="font-semibold underline hover:no-underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {isStale && (
        <div
          role="status"
          className="rounded-[var(--radius-control)] border border-[#E9C98E] bg-[var(--warning-soft)] px-4 py-2.5 text-sm font-medium text-[var(--warning)]"
        >
          Stale warning: draft parameters changed after {formatUtcTimestamp(lastRun.evaluated_at_utc)}. Exports will be labelled stale until you re-run on{' '}
          <Link to="/" className="font-semibold underline">
            Operations
          </Link>
          .
        </div>
      )}

      {/* Top Guarded Decision Summary (Actual HOLD always visible above the fold) */}
      <section className="panel-surface p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge tone="brand">
                Guarded sandbox pick: {OPTION_LABELS[result.guarded_sandbox_option]}
              </StatusBadge>
              <StatusBadge tone="danger" icon="alert">
                Actual decision: HOLD (Actual HSSE: unknown)
              </StatusBadge>
              {hasDisagreement && (
                <StatusBadge tone="warning" icon="warning">
                  Model disagreement (Pure ML: {OPTION_SHORT_LABELS[result.conditional_cost_min.pure_ml]})
                </StatusBadge>
              )}
            </div>

            <h2 className="mt-3 text-lg font-semibold text-[var(--ink)]">
              {OPTION_LABELS[result.guarded_sandbox_option]} achieves lowest guarded proxy cost, while actual operation remains HOLD
            </h2>
            {guardedRow && (
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                Versus Baseline Schedule: Delta Cost{' '}
                <strong className="tabular-nums text-[var(--ink)]">
                  {formatSignedDelta(guardedRow.deltaCost, 2, 'M IDR')}
                </strong>
                , Delta CO2{' '}
                <strong className="tabular-nums text-[var(--ink)]">
                  {formatSignedDelta(guardedRow.deltaCo2, 1, 'kg')}
                </strong>
                , Blocked inflow equiv.{' '}
                <strong className="tabular-nums text-[var(--ink)]">
                  {guardedRow.physics_blocked_h.toFixed(2)} h
                </strong>
                . Proxy metrics are illustrative only, not verified cash savings or NPT.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Main Comparison + Pareto Tabs */}
      <Tabs.Root defaultValue="frozen" className="space-y-4">
        <Tabs.List
          aria-label="Decision analysis sections"
          className="inline-flex flex-wrap gap-1.5 rounded-[var(--radius-panel)] border border-[var(--line)] bg-[var(--surface)] p-1.5"
        >
          <Tabs.Trigger
            value="frozen"
            className="min-h-[40px] rounded-[var(--radius-control)] px-4 py-2 text-sm font-semibold text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] data-[state=active]:bg-[var(--brand-soft)] data-[state=active]:text-[var(--brand)]"
          >
            Frozen policy &amp; Pareto
          </Tabs.Trigger>
          <Tabs.Trigger
            value="sensitivity"
            className="min-h-[40px] rounded-[var(--radius-control)] px-4 py-2 text-sm font-semibold text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] data-[state=active]:bg-[var(--brand-soft)] data-[state=active]:text-[var(--brand)]"
          >
            Hypothetical economic sensitivity
          </Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="frozen" className="space-y-6">
          {/* Desktop 4-option table */}
          <section className="panel-surface p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-[var(--ink)]">
              Frozen four-option comparison (Physics policy baseline)
            </h2>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Delta = option minus baseline (Baseline delta is 0.00 M IDR and 0.0 kg). Expand any row to inspect response cost/fuel and Pure ML / Hybrid estimates.
            </p>

            <div className="mt-4 hidden overflow-x-auto rounded-[var(--radius-control)] border border-[var(--line)] md:block">
              <table className="w-full min-w-[820px] border-collapse text-left text-[13px]">
                <thead className="bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">Option</th>
                    <th className="px-3 py-2.5 font-semibold">Full</th>
                    <th className="px-3 py-2.5 font-semibold">Discharge</th>
                    <th className="px-3 py-2.5 font-semibold">Blocked</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Proxy Cost</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Delta Cost</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Proxy CO2</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Delta CO2</th>
                    <th className="px-3 py-2.5 font-semibold">Pareto</th>
                    <th className="px-3 py-2.5 font-semibold">Actual</th>
                    <th className="px-3 py-2.5">
                      <span className="sr-only">Details</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {frozenRows.map((row) => {
                    const isGuarded = row.option === result.guarded_sandbox_option;
                    const isExp = Boolean(expandedOpt[row.option]);
                    return (
                      <React.Fragment key={row.option}>
                        <tr className={`border-t border-[var(--line)] ${isGuarded ? 'bg-[var(--brand-soft)]/45' : ''}`}>
                          <td className="px-3 py-3 font-semibold text-[var(--ink)]">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span>{OPTION_LABELS[row.option]}</span>
                              {isGuarded && <StatusBadge tone="brand">Guarded</StatusBadge>}
                            </div>
                          </td>
                          <td className="tabular-nums px-3 py-3">{formatHorizonHours(row.physics_full_h)}</td>
                          <td className="tabular-nums px-3 py-3">{formatHorizonHours(row.physics_release_h)}</td>
                          <td className="tabular-nums px-3 py-3">{row.physics_blocked_h.toFixed(2)} h</td>
                          <td className="tabular-nums px-3 py-3 text-right">
                            {row.physics_cost_proxy_million.toFixed(2)} M
                          </td>
                          <td
                            className={`tabular-nums px-3 py-3 text-right font-semibold ${
                              row.deltaCost < -1e-6
                                ? 'text-[var(--success)]'
                                : row.deltaCost > 1e-6
                                  ? 'text-[var(--danger)]'
                                  : ''
                            }`}
                          >
                            {formatSignedDelta(row.deltaCost, 2, 'M')}
                          </td>
                          <td className="tabular-nums px-3 py-3 text-right">
                            {row.physics_co2_proxy_kg.toFixed(1)} kg
                          </td>
                          <td
                            className={`tabular-nums px-3 py-3 text-right font-semibold ${
                              row.deltaCo2 < -1e-6
                                ? 'text-[var(--success)]'
                                : row.deltaCo2 > 1e-6
                                  ? 'text-[var(--danger)]'
                                  : ''
                            }`}
                          >
                            {formatSignedDelta(row.deltaCo2, 1, 'kg')}
                          </td>
                          <td className="px-3 py-3">
                            <StatusBadge tone={row.paretoNonDominated ? 'brand' : 'neutral'}>
                              {row.paretoNonDominated ? 'Non-dominated' : 'Dominated'}
                            </StatusBadge>
                          </td>
                          <td className="px-3 py-3">
                            <StatusBadge tone="danger">{row.actual_decision}</StatusBadge>
                          </td>
                          <td className="px-3 py-3 text-right">
                            <button
                              type="button"
                              aria-expanded={isExp}
                              aria-label={`Expand ${OPTION_LABELS[row.option]} model details`}
                              onClick={() => setExpandedOpt((p) => ({ ...p, [row.option]: !p[row.option] }))}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] border border-[var(--line)] bg-[var(--surface)]"
                            >
                              {isExp ? (
                                <ChevronDown className="h-4 w-4" aria-hidden="true" />
                              ) : (
                                <ChevronRight className="h-4 w-4" aria-hidden="true" />
                              )}
                            </button>
                          </td>
                        </tr>
                        {isExp && (
                          <tr className="border-t border-[var(--line)] bg-[var(--surface-subtle)]">
                            <td colSpan={11} className="px-4 py-3 text-xs text-[var(--ink-secondary)]">
                              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                                <div>
                                  <strong className="text-[var(--ink)]">Response proxy:</strong>{' '}
                                  {row.response_cost_proxy_million.toFixed(2)} M IDR · {row.response_fuel_proxy_L} L
                                </div>
                                <div>
                                  <strong className="text-[var(--pure-ml)]">Pure ML:</strong>{' '}
                                  Cost {row.pure_ml_cost_proxy_million.toFixed(2)} M · CO2 {row.pure_ml_co2_proxy_kg.toFixed(1)} kg
                                </div>
                                <div>
                                  <strong className="text-[var(--hybrid)]">Hybrid:</strong>{' '}
                                  Cost {row.hybrid_cost_proxy_million.toFixed(2)} M · CO2 {row.hybrid_co2_proxy_kg.toFixed(1)} kg
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile stacked option cards (<768px) */}
            <div className="mt-4 space-y-3 md:hidden">
              {frozenRows.map((row) => {
                const isGuarded = row.option === result.guarded_sandbox_option;
                return (
                  <div
                    key={row.option}
                    className={`rounded-[var(--radius-control)] border p-3.5 ${
                      isGuarded ? 'border-[var(--brand)] bg-[var(--brand-soft)]/35' : 'border-[var(--line)]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[var(--ink)]">{OPTION_LABELS[row.option]}</span>
                      <StatusBadge tone="danger">{row.actual_decision}</StatusBadge>
                    </div>
                    <dl className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <dt className="text-[var(--ink-muted)]">Proxy Cost (Delta)</dt>
                        <dd className="tabular-nums font-semibold">
                          {row.physics_cost_proxy_million.toFixed(2)} M ({formatSignedDelta(row.deltaCost, 2, 'M')})
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[var(--ink-muted)]">Proxy CO2 (Delta)</dt>
                        <dd className="tabular-nums font-semibold">
                          {row.physics_co2_proxy_kg.toFixed(1)} kg ({formatSignedDelta(row.deltaCo2, 1, 'kg')})
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[var(--ink-muted)]">Blocked equiv.</dt>
                        <dd className="tabular-nums font-semibold">{row.physics_blocked_h.toFixed(2)} h</dd>
                      </div>
                      <div>
                        <dt className="text-[var(--ink-muted)]">Pareto</dt>
                        <dd className="font-semibold">{row.paretoNonDominated ? 'Non-dominated' : 'Dominated'}</dd>
                      </div>
                    </dl>
                  </div>
                );
              })}
            </div>
          </section>

          <ChartFrame
            title="Cost vs CO2 proxy Pareto frontier (zoomed non-zero axes)"
            caption="Notice: axes are zoomed to option range (non-zero origin) to inspect Cost vs CO2 trade-offs. Non-dominated options are NOT safety-qualified or approved."
            sourceFootnote="Source: Frozen Phase 6 physics proxy outputs (4 M IDR/h blocked, 60 L/h, 2.7 kg CO2e/L). Proxy dimensions only."
            option={paretoOption}
            height={310}
            fallbackTable={
              <table className="w-full border-collapse text-left text-xs">
                <thead className="bg-[var(--surface-subtle)]">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Option</th>
                    <th className="px-3 py-2 text-right font-semibold">Proxy Cost (M IDR)</th>
                    <th className="px-3 py-2 text-right font-semibold">Proxy CO2 (kg)</th>
                    <th className="px-3 py-2 font-semibold">Pareto status</th>
                  </tr>
                </thead>
                <tbody>
                  {frozenRows.map((r) => (
                    <tr key={r.option} className="border-t border-[var(--line)]">
                      <td className="px-3 py-2 font-medium">{OPTION_LABELS[r.option]}</td>
                      <td className="tabular-nums px-3 py-2 text-right">{r.physics_cost_proxy_million.toFixed(2)}</td>
                      <td className="tabular-nums px-3 py-2 text-right">{r.physics_co2_proxy_kg.toFixed(1)}</td>
                      <td className="px-3 py-2">{r.paretoNonDominated ? 'Non-dominated' : 'Dominated'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            }
          />
        </Tabs.Content>

        <Tabs.Content value="sensitivity" className="space-y-5">
          <section className="panel-surface p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--line)] pb-3">
              <div>
                <h2 className="text-lg font-semibold text-[var(--ink)]">
                  Hypothetical economic sensitivity (separate from frozen policy)
                </h2>
                <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                  Edits below recompute proxy cost and CO2 over the same physics blocked-equivalent hours. Frozen guarded sandbox pick (
                  <strong>{OPTION_LABELS[result.guarded_sandbox_option]}</strong>) and actual HOLD never change.
                </p>
              </div>
              <button
                type="button"
                onClick={resetSensitivity}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset defaults</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="sens-rig-rate" className="block text-xs font-semibold text-[var(--ink)]">
                  Blocked-hour rig rate (M IDR/h)
                </label>
                <input
                  id="sens-rig-rate"
                  type="number"
                  step="0.5"
                  min="0"
                  value={sensitivity.blockedCostMillionPerH}
                  onChange={(e) =>
                    setSensitivity((p) => ({
                      ...p,
                      blockedCostMillionPerH: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="tabular-nums mt-1 min-h-[40px] w-full rounded-[var(--radius-control)] border border-[var(--control-line)] px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="sens-rig-fuel" className="block text-xs font-semibold text-[var(--ink)]">
                  Blocked-hour fuel proxy (L/h)
                </label>
                <input
                  id="sens-rig-fuel"
                  type="number"
                  step="5"
                  min="0"
                  value={sensitivity.blockedFuelLPerH}
                  onChange={(e) =>
                    setSensitivity((p) => ({
                      ...p,
                      blockedFuelLPerH: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="tabular-nums mt-1 min-h-[40px] w-full rounded-[var(--radius-control)] border border-[var(--control-line)] px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="sens-co2" className="block text-xs font-semibold text-[var(--ink)]">
                  Emission factor (kg CO2e/L)
                </label>
                <input
                  id="sens-co2"
                  type="number"
                  step="0.1"
                  min="0"
                  value={sensitivity.co2KgPerL}
                  onChange={(e) =>
                    setSensitivity((p) => ({
                      ...p,
                      co2KgPerL: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="tabular-nums mt-1 min-h-[40px] w-full rounded-[var(--radius-control)] border border-[var(--control-line)] px-3 text-sm"
                />
              </div>
            </div>

            <div className="overflow-x-auto rounded-[var(--radius-control)] border border-[var(--line)]">
              <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                <thead className="bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">Option</th>
                    <th className="px-3 py-2.5 font-semibold">Response cost (M IDR)</th>
                    <th className="px-3 py-2.5 font-semibold">Response fuel (L)</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Sensitivity Cost</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Delta Cost</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Sensitivity CO2</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Delta CO2</th>
                  </tr>
                </thead>
                <tbody>
                  {sensitivityRows.map((row) => (
                    <tr
                      key={row.option}
                      className={`border-t border-[var(--line)] ${row.isLowestCost ? 'bg-[var(--warning-soft)]/45' : ''}`}
                    >
                      <td className="px-3 py-2.5 font-semibold text-[var(--ink)]">
                        {OPTION_LABELS[row.option]}
                        {row.isLowestCost && (
                          <span className="ml-2 text-[11px] font-semibold text-[var(--warning)]">
                            (Lowest sensitivity)
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          aria-label={`${OPTION_LABELS[row.option]} response cost million IDR`}
                          value={row.respCost}
                          onChange={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            setSensitivity((p) => ({
                              ...p,
                              optionCosts: { ...p.optionCosts, [row.option]: val },
                            }));
                          }}
                          className="tabular-nums min-h-[34px] w-24 rounded border border-[var(--control-line)] px-2 text-xs"
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="number"
                          step="5"
                          min="0"
                          aria-label={`${OPTION_LABELS[row.option]} response fuel liters`}
                          value={row.respFuel}
                          onChange={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            setSensitivity((p) => ({
                              ...p,
                              optionFuels: { ...p.optionFuels, [row.option]: val },
                            }));
                          }}
                          className="tabular-nums min-h-[34px] w-24 rounded border border-[var(--control-line)] px-2 text-xs"
                        />
                      </td>
                      <td className="tabular-nums px-3 py-2.5 text-right font-semibold">
                        {row.costMillion.toFixed(2)} M
                      </td>
                      <td className="tabular-nums px-3 py-2.5 text-right">
                        {formatSignedDelta(row.deltaCost, 2, 'M')}
                      </td>
                      <td className="tabular-nums px-3 py-2.5 text-right font-semibold">
                        {row.co2Kg.toFixed(1)} kg
                      </td>
                      <td className="tabular-nums px-3 py-2.5 text-right">
                        {formatSignedDelta(row.deltaCo2, 1, 'kg')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </Tabs.Content>
      </Tabs.Root>

      {/* 7-Row Hypothetical HSSE Checklist (Always keeps actual HOLD) */}
      <section className="panel-surface p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--line)] pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-[var(--ink)]">
                Hypothetical HSSE readiness checklist (7 criteria)
              </h2>
              <StatusBadge tone="danger" icon="alert">
                Actual operational decision: HOLD
              </StatusBadge>
            </div>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Simulated review aid only; actual field evidence is unavailable in this sandbox. Checking criteria never grants operational transfer clearance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge
              tone={hsseCounts.fulfilled === hsseCounts.total ? 'success' : 'neutral'}
              icon={hsseCounts.fulfilled === hsseCounts.total ? 'check' : 'info'}
            >
              Hypothetically fulfilled {hsseCounts.fulfilled}/{hsseCounts.total} · Unknown {hsseCounts.unknown} · Not fulfilled {hsseCounts.notFulfilled}
            </StatusBadge>
            <button
              type="button"
              onClick={resetHsseChecklist}
              className="min-h-[38px] rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            >
              Reset checklist
            </button>
          </div>
        </div>

        {hsseCounts.fulfilled === hsseCounts.total && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[#B4DEC6] bg-[var(--success-soft)] px-4 py-3 text-sm text-[var(--ink)]"
          >
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--success)]" aria-hidden="true" />
            <div>
              <strong>Hypothetical sandbox eligible (7/7 simulated); actual HOLD unchanged.</strong>{' '}
              <span className="text-xs text-[var(--ink-secondary)]">
                Real offshore waste transfer still requires verified physical tank soundings, vessel DP clearance, and signed PIC Permit to Work.
              </span>
            </div>
          </div>
        )}

        <div className="space-y-3">
          {hsseChecklist.map((item, idx) => (
            <div
              key={item.id}
              className="flex flex-col gap-3 rounded-[var(--radius-control)] border border-[var(--line)] bg-[var(--surface-subtle)] p-4 lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[var(--ink)]">
                  {idx + 1}. {item.label}
                </p>
                <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                  <strong>Required field evidence:</strong> {item.requiredEvidence}
                </p>
              </div>

              <div
                role="radiogroup"
                aria-label={`Simulated status for ${item.label}`}
                className="flex flex-wrap gap-1.5 shrink-0"
              >
                {(
                  [
                    { val: 'unknown', label: 'Unknown' },
                    { val: 'fulfilled', label: 'Fulfilled' },
                    { val: 'not_fulfilled', label: 'Not fulfilled' },
                  ] as Array<{ val: HsseStatus; label: string }>
                ).map((opt) => {
                  const active = item.status === opt.val;
                  const activeClasses =
                    opt.val === 'fulfilled'
                      ? 'border-[var(--success)] bg-[var(--success-soft)] text-[var(--success)]'
                      : opt.val === 'not_fulfilled'
                        ? 'border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger)]'
                        : 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]';

                  return (
                    <button
                      key={opt.val}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setCriterionStatus(item.id, opt.val)}
                      className={`min-h-[40px] rounded-[var(--radius-control)] border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? activeClasses
                          : 'border-[var(--control-line)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:bg-[var(--surface)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-start gap-2 rounded-[var(--radius-control)] border border-[#E7B6BC] bg-[var(--danger-soft)] px-4 py-3 text-xs text-[var(--danger)]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            <strong>Safety invariant:</strong> All four response options remain on <strong>Actual decision: HOLD</strong> with <strong>Actual HSSE: unknown</strong> regardless of simulated checklist selections.
          </span>
        </div>
      </section>
    </div>
  );
};
