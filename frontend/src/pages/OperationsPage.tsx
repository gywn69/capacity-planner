import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import type * as echarts from 'echarts';
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  MoreHorizontal,
  PanelRightClose,
  PanelRightOpen,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Table,
  Upload,
  X,
} from 'lucide-react';
import { useScenario, validateDraftParams } from '../context/ScenarioContext';
import { BASE_AXIS, BASE_TEXT_STYLE, BASE_TOOLTIP, CHART_COLORS } from '../lib/chartTheme';
import {
  describePointGap,
  formatAlertState,
  formatHorizonHours,
  formatScore,
  formatSignedDelta,
  formatUtcTimestamp,
  isCapped24h,
  OPTION_DESCRIPTIONS,
  OPTION_LABELS,
  OPTION_SHORT_LABELS,
  optionDelta,
  RESIDUAL_RANGE_NOTE,
} from '../lib/format';
import type { OptionId, OptionOutput } from '../types/api';
import { ScenarioEditorBody, ScenarioEditorSheet } from '../components/operations/ScenarioEditor';
import { ChartFrame } from '../components/ui/ChartFrame';
import { Disclosure } from '../components/ui/Disclosure';
import { EmptyErrorState } from '../components/ui/EmptyErrorState';
import { RouteHeading } from '../components/ui/RouteHeading';
import { StatusBadge } from '../components/ui/StatusBadge';

const LANE_ORDER: OptionId[] = ['combined', 'reserve_2m3', 'advance_2h', 'baseline'];
const DISPLAY_ORDER: OptionId[] = ['baseline', 'advance_2h', 'reserve_2m3', 'combined'];

export const OperationsPage: React.FC = () => {
  const {
    presets,
    bootError,
    isBooting,
    activePresetId,
    draftParams,
    lastRun,
    isRunning,
    forecastError,
    isStale,
    lastActionNote,
    clearActionNote,
    retryBoot,
    loadPreset,
    resetToPreset,
    importScenarioJson,
    runForecast,
  } = useScenario();

  const [selectedPresetChoice, setSelectedPresetChoice] = useState<string>(activePresetId);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [dockedEditor, setDockedEditor] = useState(false);
  const [actionsMenuOpen, setActionsMenuOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [showResidualBands, setShowResidualBands] = useState(true);
  const [expandedOptions, setExpandedOptions] = useState<Record<string, boolean>>({});
  const [mobileTableDialogOpen, setMobileTableDialogOpen] = useState(false);

  const actionsMenuRef = useRef<HTMLDivElement | null>(null);
  const actionsTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setSelectedPresetChoice(activePresetId);
  }, [activePresetId]);

  useEffect(() => {
    if (!actionsMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(e.target as Node)) {
        setActionsMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActionsMenuOpen(false);
        actionsTriggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [actionsMenuOpen]);

  const validationError = draftParams ? validateDraftParams(draftParams) : null;

  const result = lastRun?.result ?? null;
  const optionsByName = useMemo(() => {
    const map = new Map<OptionId, OptionOutput>();
    if (result) {
      for (const opt of result.options) {
        map.set(opt.option, opt);
      }
    }
    return map;
  }, [result]);

  const baseline = optionsByName.get('baseline') ?? null;
  const guardedOpt = result ? optionsByName.get(result.guarded_sandbox_option) ?? null : null;

  const timelineOption = useMemo<echarts.EChartsCoreOption>(() => {
    if (!result) return {};
    const lanes = LANE_ORDER.map((id) => optionsByName.get(id)).filter((x): x is OptionOutput => Boolean(x));
    const laneNames = lanes.map((o) => OPTION_SHORT_LABELS[o.option]);

    const fullBandData: Array<[number, number, number, OptionId]> = lanes.map((o, idx) => [
      idx,
      o.full_validation_error_band_h[0],
      o.full_validation_error_band_h[1],
      o.option,
    ]);
    const releaseBandData: Array<[number, number, number, OptionId]> = lanes.map((o, idx) => [
      idx,
      o.release_validation_error_band_h[0],
      o.release_validation_error_band_h[1],
      o.option,
    ]);

    const baselineRow = optionsByName.get('baseline');
    const baselineIdx = lanes.findIndex((o) => o.option === 'baseline');
    const baselineGap =
      baselineRow ? describePointGap(baselineRow.physics_full_h, baselineRow.physics_release_h) : null;

    const fullPoints = lanes.map((o, idx) => {
      const closeToRelease = Math.abs(o.physics_release_h - o.physics_full_h) < 3.2;
      const nearRightEdge = o.physics_full_h > 19.5;
      return {
        value: [o.physics_full_h, idx],
        option: o.option,
        band: o.full_validation_error_band_h,
        symbolOffset: [0, showResidualBands ? -7 : 0] as [number, number],
        label: {
          show: true,
          position: nearRightEdge ? 'left' : closeToRelease ? 'top' : 'right',
          distance: 6,
          formatter: () => formatHorizonHours(o.physics_full_h),
          color: CHART_COLORS.physics,
          fontFamily: '"Inter Variable", system-ui, sans-serif',
          fontWeight: 600,
          fontSize: 12,
        },
      };
    });

    const releasePoints = lanes.map((o, idx) => {
      const nearRightEdge = o.physics_release_h > 18.5;
      const closeToFull = Math.abs(o.physics_release_h - o.physics_full_h) < 3.2;
      return {
        value: [o.physics_release_h, idx],
        option: o.option,
        band: o.release_validation_error_band_h,
        symbolOffset: [0, showResidualBands ? 7 : 0] as [number, number],
        label: {
          show: true,
          position: nearRightEdge ? 'left' : closeToFull ? 'bottom' : 'right',
          distance: 6,
          formatter: () => formatHorizonHours(o.physics_release_h),
          color: CHART_COLORS.discharge,
          fontFamily: '"Inter Variable", system-ui, sans-serif',
          fontWeight: 600,
          fontSize: 12,
        },
      };
    });

    const makeBandSeries = (
      name: string,
      data: Array<[number, number, number, OptionId]>,
      offsetPx: number,
      fillColor: string,
      strokeColor: string
    ) => ({
      name,
      type: 'custom',
      silent: false,
      z: 2,
      renderItem: (
        _params: unknown,
        api: {
          value: (i: number) => number;
          coord: (val: [number, number]) => [number, number];
        }
      ) => {
        const laneIdx = api.value(0);
        const start = api.coord([api.value(1), laneIdx]);
        const end = api.coord([api.value(2), laneIdx]);
        const height = 8;
        return {
          type: 'rect',
          shape: {
            x: start[0],
            y: start[1] + offsetPx - height / 2,
            width: Math.max(2, end[0] - start[0]),
            height,
            r: 4,
          },
          style: {
            fill: fillColor,
            stroke: strokeColor,
            lineWidth: 1,
          },
        };
      },
      data,
    });

    return {
      animation: false,
      textStyle: BASE_TEXT_STYLE,
      grid: { left: 96, right: 24, top: 26, bottom: 38, containLabel: false },
      tooltip: {
        ...BASE_TOOLTIP,
        trigger: 'item',
        formatter: (raw: {
          seriesName?: string;
          data?: { value?: [number, number]; band?: [number, number]; option?: OptionId } | Array<number | string>;
        }) => {
          if (!raw.data) return '';
          if (Array.isArray(raw.data)) {
            const lo = Number(raw.data[1]).toFixed(2);
            const hi = Number(raw.data[2]).toFixed(2);
            const optId = raw.data[3] as OptionId;
            if (typeof optId !== 'string') return '';
            return `<strong>${OPTION_LABELS[optId]}</strong><br/>${raw.seriesName}: ${lo} h to ${hi} h<br/><span style="color:#52677B">${RESIDUAL_RANGE_NOTE}</span>`;
          }
          const val = raw.data.value?.[0] ?? 0;
          const optId = raw.data.option as OptionId;
          const band = raw.data.band;
          return `<strong>${OPTION_LABELS[optId]}</strong><br/>${raw.seriesName}: <b>${formatHorizonHours(val)}</b>${
            band ? `<br/>${RESIDUAL_RANGE_NOTE}: [${band[0].toFixed(2)}, ${band[1].toFixed(2)}] h` : ''
          }`;
        },
      },
      xAxis: {
        ...BASE_AXIS,
        type: 'value',
        min: 0,
        max: 24,
        interval: 4,
        name: 'Hours from t0 (0 to 24 h capped horizon)',
        nameLocation: 'middle',
        nameGap: 24,
        axisLabel: { color: CHART_COLORS.inkSecondary, fontSize: 12, formatter: '{value} h' },
      },
      yAxis: {
        ...BASE_AXIS,
        type: 'category',
        data: laneNames,
        splitLine: { show: false },
        axisLabel: { color: CHART_COLORS.ink, fontWeight: 600, fontSize: 12 },
      },
      series: [
        ...(baselineGap && baselineRow && baselineIdx >= 0
          ? [
              {
                name: 'Baseline point gap',
                type: 'custom',
                silent: true,
                z: 3,
                renderItem: (
                  _params: unknown,
                  api: { value: (i: number) => number; coord: (val: [number, number]) => [number, number] }
                ) => {
                  const p1 = api.coord([api.value(1), api.value(0)]);
                  const p2 = api.coord([api.value(2), api.value(0)]);
                  const spanPx = p2[0] - p1[0];
                  const thresholdX = api.coord([4, api.value(0)])[0];
                  const capX = api.coord([24, api.value(0)])[0];
                  // Keep gap annotation clear of the 4 h threshold and 24 h cap labels.
                  const midX = (p1[0] + p2[0]) / 2;
                  const labelX =
                    Math.abs(midX - thresholdX) < 58 && p2[0] - thresholdX > 64
                      ? (thresholdX + p2[0]) / 2
                      : midX;
                  const showGapText = spanPx >= 150 && capX - labelX > 76;
                  return {
                    type: 'group',
                    children: [
                      {
                        type: 'line',
                        shape: { x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1] },
                        style: { stroke: CHART_COLORS.inkMuted, lineWidth: 1.25, lineDash: [3, 3] },
                      },
                      ...(showGapText
                        ? [
                            {
                              type: 'text',
                              style: {
                                x: labelX,
                                y: p1[1] - 14,
                                text: `Gap ${baselineGap.text}`,
                                textAlign: 'center',
                                fill: CHART_COLORS.inkSecondary,
                                font: '600 12px "Inter Variable", system-ui, sans-serif',
                              },
                            },
                          ]
                        : []),
                    ],
                  };
                },
                data: [[baselineIdx, baselineRow.physics_full_h, baselineRow.physics_release_h]],
              },
            ]
          : []),
        ...(showResidualBands
          ? [
              makeBandSeries(
                'Full residual range',
                fullBandData,
                -7,
                CHART_COLORS.physicsFill,
                CHART_COLORS.physicsBorder
              ),
              makeBandSeries(
                'Discharge residual range',
                releaseBandData,
                7,
                CHART_COLORS.dischargeFill,
                CHART_COLORS.dischargeBorder
              ),
            ]
          : []),
        {
          name: 'Time to full (no transfer)',
          type: 'scatter',
          symbol: 'circle',
          symbolSize: 10,
          z: 5,
          itemStyle: {
            color: CHART_COLORS.physics,
            borderColor: '#FFFFFF',
            borderWidth: 1.5,
          },
          data: fullPoints,
          markArea: {
            silent: true,
            itemStyle: { color: CHART_COLORS.alertZoneFill },
            data: [[{ xAxis: 0 }, { xAxis: 4 }]],
          },
          markLine: {
            symbol: ['none', 'none'],
            silent: true,
            data: [
              {
                xAxis: 4,
                lineStyle: { color: CHART_COLORS.danger, type: 'dashed', width: 1.5 },
                label: {
                  show: true,
                  position: 'end',
                  rotate: 0,
                  distance: 4,
                  formatter: '4 h threshold',
                  color: CHART_COLORS.danger,
                  fontFamily: '"Inter Variable", system-ui, sans-serif',
                  fontWeight: 600,
                  fontSize: 12,
                },
              },
              {
                xAxis: 24,
                lineStyle: { color: CHART_COLORS.inkMuted, type: 'dotted', width: 1.5 },
                label: {
                  show: true,
                  position: 'end',
                  rotate: 0,
                  distance: 4,
                  align: 'right',
                  formatter: '24 h cap',
                  color: CHART_COLORS.inkSecondary,
                  fontFamily: '"Inter Variable", system-ui, sans-serif',
                  fontWeight: 600,
                  fontSize: 12,
                },
              },
            ],
          },
        },
        {
          name: 'First simulated discharge',
          type: 'scatter',
          symbol: 'diamond',
          symbolSize: 11,
          z: 6,
          itemStyle: {
            color: CHART_COLORS.discharge,
            borderColor: '#FFFFFF',
            borderWidth: 1.5,
          },
          data: releasePoints,
        },
      ],
    };
  }, [optionsByName, result, showResidualBands]);

  const handleImportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = importScenarioJson(importText);
    if (!res.ok) {
      setImportError(res.error ?? 'Failed to import scenario JSON.');
      return;
    }
    setImportError(null);
    setImportText('');
    setImportOpen(false);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setImportText(text);
    setImportError(null);
  };

  if (isBooting && !lastRun) {
    return (
      <div className="space-y-3">
        <RouteHeading title="Operations" subtitle="Scenario planning · 24 h horizon" />
        <EmptyErrorState
          variant="loading"
          title="Initializing Phase 6 computational engine"
          description="Verifying artifact SHA-256 checksums and evaluating initial in-support scenario."
        />
      </div>
    );
  }

  if (bootError && !lastRun) {
    return (
      <div className="space-y-3">
        <RouteHeading title="Operations" subtitle="Scenario planning · 24 h horizon" />
        <EmptyErrorState
          variant="error"
          title="Local backend API is unavailable"
          description={bootError}
          onRetry={retryBoot}
        />
      </div>
    );
  }

  const fillRatioPct =
    draftParams && draftParams.cap > 0
      ? Math.min(100, Math.max(0, (draftParams.fill / draftParams.cap) * 100))
      : 0;

  const fullPrecedesRelease =
    baseline !== null && baseline.physics_full_h < baseline.physics_release_h - 1e-6;
  const pointGap = baseline ? describePointGap(baseline.physics_full_h, baseline.physics_release_h) : null;

  const presetSelectedDiffers = selectedPresetChoice !== activePresetId;
  const draftStateText = !lastRun
    ? 'Draft not evaluated'
    : presetSelectedDiffers
      ? 'Selected preset not loaded'
      : isStale
        ? 'Draft edited (stale)'
        : 'Matches last run';

  const renderFullComparisonTable = () => {
    if (!result || !baseline) return null;
    return (
      <table className="w-full min-w-[720px] border-collapse text-left text-[13.5px]">
        <thead className="bg-[var(--surface-head)] text-[var(--ink-secondary)]">
          <tr>
            <th className="px-3 py-2.5 font-semibold">Option</th>
            <th className="px-3 py-2.5 font-semibold">Full (no transfer)</th>
            <th className="px-3 py-2.5 font-semibold">First discharge</th>
            <th className="px-3 py-2.5 font-semibold">Blocked equiv.</th>
            <th className="px-3 py-2.5 text-right font-semibold">Proxy Cost</th>
            <th className="px-3 py-2.5 text-right font-semibold">Delta Cost</th>
            <th className="px-3 py-2.5 text-right font-semibold">Proxy CO2</th>
            <th className="px-3 py-2.5 text-right font-semibold">Delta CO2</th>
            <th className="px-3 py-2.5 font-semibold">Actual</th>
            <th className="px-3 py-2.5 font-semibold">
              <span className="sr-only">Expand details</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {DISPLAY_ORDER.map((optId) => {
            const row = optionsByName.get(optId);
            if (!row) return null;
            const isGuarded = result.guarded_sandbox_option === optId;
            const isBaseline = optId === 'baseline';
            const deltaCost = optionDelta(
              row.physics_cost_proxy_million,
              baseline.physics_cost_proxy_million,
              isBaseline
            );
            const deltaCo2 = optionDelta(row.physics_co2_proxy_kg, baseline.physics_co2_proxy_kg, isBaseline);
            const isExpanded = Boolean(expandedOptions[optId]);

            return (
              <React.Fragment key={optId}>
                <tr
                  className={`border-t border-[var(--line)] ${
                    isGuarded ? 'bg-[var(--brand-soft)]/45' : 'bg-[var(--surface)]'
                  }`}
                >
                  <td className="px-3 py-2.5 font-semibold text-[var(--ink)]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span>{OPTION_LABELS[optId]}</span>
                      {isGuarded && <StatusBadge tone="brand">Guarded pick</StatusBadge>}
                    </div>
                  </td>
                  <td className="tabular-nums px-3 py-2.5">{formatHorizonHours(row.physics_full_h)}</td>
                  <td className="tabular-nums px-3 py-2.5">{formatHorizonHours(row.physics_release_h)}</td>
                  <td className="tabular-nums px-3 py-2.5">{row.physics_blocked_h.toFixed(2)} h</td>
                  <td className="tabular-nums px-3 py-2.5 text-right">
                    {row.physics_cost_proxy_million.toFixed(2)} M
                  </td>
                  <td
                    className={`tabular-nums px-3 py-2.5 text-right font-semibold ${
                      deltaCost < -1e-6
                        ? 'text-[var(--success)]'
                        : deltaCost > 1e-6
                          ? 'text-[var(--danger)]'
                          : 'text-[var(--ink-secondary)]'
                    }`}
                  >
                    {formatSignedDelta(deltaCost, 2, 'M')}
                  </td>
                  <td className="tabular-nums px-3 py-2.5 text-right">
                    {row.physics_co2_proxy_kg.toFixed(1)} kg
                  </td>
                  <td
                    className={`tabular-nums px-3 py-2.5 text-right font-semibold ${
                      deltaCo2 < -1e-6
                        ? 'text-[var(--success)]'
                        : deltaCo2 > 1e-6
                          ? 'text-[var(--danger)]'
                          : 'text-[var(--ink-secondary)]'
                    }`}
                  >
                    {formatSignedDelta(deltaCo2, 1, 'kg')}
                  </td>
                  <td className="px-3 py-2.5">
                    <StatusBadge tone="danger">{row.actual_decision}</StatusBadge>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      aria-label={`Toggle details for ${OPTION_LABELS[optId]}`}
                      onClick={() =>
                        setExpandedOptions((prev) => ({ ...prev, [optId]: !prev[optId] }))
                      }
                      className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                    >
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </td>
                </tr>
                {isExpanded && (
                  <tr className="border-t border-[var(--line)] bg-[var(--surface-subtle)]">
                    <td colSpan={10} className="px-4 py-3 text-xs text-[var(--ink-secondary)]">
                      <p className="mb-1.5 text-[13px] text-[var(--ink)]">{OPTION_DESCRIPTIONS[optId]}</p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <div>
                          <strong className="text-[var(--ink)]">Response proxy inputs:</strong>{' '}
                          Cost {row.response_cost_proxy_million.toFixed(2)} M IDR · Fuel{' '}
                          {row.response_fuel_proxy_L.toFixed(1)} L
                        </div>
                        <div>
                          <strong className="text-[var(--pure-ml)]">Pure ML (research):</strong>{' '}
                          Full {formatHorizonHours(row.pure_ml_full_h)} · Blocked{' '}
                          {row.pure_ml_blocked_h.toFixed(2)} h · Cost{' '}
                          {row.pure_ml_cost_proxy_million.toFixed(2)} M IDR
                        </div>
                        <div>
                          <strong className="text-[var(--hybrid)]">Hybrid (research):</strong>{' '}
                          Full {formatHorizonHours(row.hybrid_full_h)} · Blocked{' '}
                          {row.hybrid_blocked_h.toFixed(2)} h · Cost{' '}
                          {row.hybrid_cost_proxy_million.toFixed(2)} M IDR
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
    );
  };

  const analysisStack = result && baseline && (
    <>
      {/* Full-width Event Comparison Timeline */}
      <ChartFrame
        title="Event comparison timeline (0 to 24 h horizon)"
        caption="Frozen Phase 6 physics estimates across the four matched options. Time to full assumes zero transfer; first discharge requires ETA + 1.5 h setup inside weather limits."
        sourceFootnote={`Source: Frozen Phase 6 discrete simulator (15-min step, 24 h cap). Residual bars show ${RESIDUAL_RANGE_NOTE} (+/-2.95 h full, +/-14.00 h release).`}
        option={timelineOption}
        height={212}
        headerActions={
          <button
            type="button"
            aria-pressed={showResidualBands}
            onClick={() => setShowResidualBands((v) => !v)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--ink)] hover:border-[var(--control-line)] hover:bg-[var(--surface-subtle)]"
          >
            <span>{showResidualBands ? 'Hide residual ranges' : 'Show residual ranges'}</span>
          </button>
        }
        legendContent={
          <>
            <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ink)]">
              <span aria-hidden="true" className="inline-block h-3 w-3 rounded-full bg-[var(--physics)]" />
              Time to full (no transfer)
            </span>
            <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ink)]">
              <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rotate-45 bg-[var(--discharge)]" />
              First simulated discharge
            </span>
            {showResidualBands && (
              <>
                <span className="inline-flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
                  <span
                    aria-hidden="true"
                    className="inline-block h-3 w-5 rounded border border-[rgba(8,120,138,0.48)] bg-[rgba(8,120,138,0.14)]"
                  />
                  Full 90th synth. residual range
                </span>
                <span className="inline-flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
                  <span
                    aria-hidden="true"
                    className="inline-block h-3 w-5 rounded border border-[rgba(148,96,11,0.48)] bg-[rgba(148,96,11,0.13)]"
                  />
                  Discharge 90th synth. residual range
                </span>
              </>
            )}
          </>
        }
        fallbackTable={
          <table className="w-full border-collapse text-left text-[13px]">
            <thead className="bg-[var(--surface-head)] text-[var(--ink-secondary)]">
              <tr>
                <th className="px-3 py-2 font-semibold">Option</th>
                <th className="px-3 py-2 font-semibold">Time to full</th>
                <th className="px-3 py-2 font-semibold">Full residual range</th>
                <th className="px-3 py-2 font-semibold">First discharge</th>
                <th className="px-3 py-2 font-semibold">Discharge residual range</th>
              </tr>
            </thead>
            <tbody>
              {DISPLAY_ORDER.map((id) => {
                const row = optionsByName.get(id);
                if (!row) return null;
                return (
                  <tr key={id} className="border-t border-[var(--line)]">
                    <td className="px-3 py-2 font-medium text-[var(--ink)]">{OPTION_LABELS[id]}</td>
                    <td className="tabular-nums px-3 py-2">{formatHorizonHours(row.physics_full_h)}</td>
                    <td className="tabular-nums px-3 py-2">
                      [{row.full_validation_error_band_h[0].toFixed(2)}, {row.full_validation_error_band_h[1].toFixed(2)}] h
                    </td>
                    <td className="tabular-nums px-3 py-2">{formatHorizonHours(row.physics_release_h)}</td>
                    <td className="tabular-nums px-3 py-2">
                      [{row.release_validation_error_band_h[0].toFixed(2)}, {row.release_validation_error_band_h[1].toFixed(2)}] h
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        }
      />

      {/* Guarded option action callout (visible above 900px fold on desktop) */}
      <div
        data-testid="ops-guarded-callout"
        className="panel-surface flex flex-wrap items-center justify-between gap-3 border-l-[3px] border-l-[var(--brand)] px-4 py-2.5 sm:px-5"
      >
        <div className="min-w-0">
          <p className="text-[14px] font-semibold leading-snug text-[var(--ink)]">
            Locked policy selection: {OPTION_LABELS[result.guarded_sandbox_option]}
            {guardedOpt && (
              <span className="tabular-nums ml-2 text-[13.5px] font-semibold text-[var(--brand)]">
                (Delta Cost{' '}
                {formatSignedDelta(
                  optionDelta(
                    guardedOpt.physics_cost_proxy_million,
                    baseline.physics_cost_proxy_million,
                    result.guarded_sandbox_option === 'baseline'
                  ),
                  2,
                  'M IDR'
                )}
                , Delta CO2{' '}
                {formatSignedDelta(
                  optionDelta(
                    guardedOpt.physics_co2_proxy_kg,
                    baseline.physics_co2_proxy_kg,
                    result.guarded_sandbox_option === 'baseline'
                  ),
                  1,
                  'kg'
                )}
                )
              </span>
            )}
          </p>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            Policy switch: {result.ai_policy_switch ? 'Applied' : 'No (physics selection retained)'} · Actual decision: HOLD (HSSE unknown).
          </p>
        </div>
        <Link
          to="/decisions"
          className="inline-flex min-h-[38px] items-center gap-2 rounded-[var(--radius-control)] border border-[var(--brand-line)] bg-[var(--brand-soft)] px-3.5 py-1.5 text-[13px] font-semibold text-[var(--brand)] hover:bg-[#d5eaee]"
        >
          <span>Compare Pareto &amp; HSSE</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {/* Response comparison table */}
      <section className="panel-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[17px] sm:text-[18px] font-semibold leading-[1.25] text-[var(--ink)]">
              Response comparison (4 matched options)
            </h2>
            <p className="mt-0.5 text-[14px] text-[var(--ink-secondary)]">
              Signed delta = option minus baseline (Baseline delta is 0.00 M IDR / 0.0 kg). Negative values show proxy reduction.
            </p>
          </div>
          <Dialog.Root open={mobileTableDialogOpen} onOpenChange={setMobileTableDialogOpen}>
            <Dialog.Trigger asChild>
              <button
                type="button"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)] lg:hidden"
              >
                <Table className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Full table</span>
              </button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-40 bg-[rgba(19,38,58,0.38)]" />
              <Dialog.Content
                aria-describedby={undefined}
                className="fixed left-1/2 top-1/2 z-50 max-h-[85vh] w-[94vw] max-w-[960px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[var(--radius-panel)] border border-[var(--line)] bg-[var(--surface)] p-4 shadow-[var(--shadow-overlay)] sm:p-5"
              >
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <Dialog.Title className="text-[17px] font-semibold text-[var(--ink)]">
                      Response comparison table (4 matched options)
                    </Dialog.Title>
                    <p className="text-xs text-[var(--ink-muted)]">
                      Signed delta = option minus baseline. Actual decision remains HOLD.
                    </p>
                  </div>
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      aria-label="Close full comparison table"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </Dialog.Close>
                </div>
                <div className="overflow-x-auto rounded-[var(--radius-control)] border border-[var(--line)]">
                  {renderFullComparisonTable()}
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>

        {/* Desktop table (>=1024px) */}
        <div className="mt-3 hidden overflow-x-auto rounded-[var(--radius-control)] border border-[var(--line)] lg:block">
          {renderFullComparisonTable()}
        </div>

        {/* Mobile & tablet compact option cards (<1024px) */}
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:hidden">
          {DISPLAY_ORDER.map((optId) => {
            const row = optionsByName.get(optId);
            if (!row) return null;
            const isGuarded = result.guarded_sandbox_option === optId;
            const isBaseline = optId === 'baseline';
            const deltaCost = optionDelta(
              row.physics_cost_proxy_million,
              baseline.physics_cost_proxy_million,
              isBaseline
            );
            const deltaCo2 = optionDelta(row.physics_co2_proxy_kg, baseline.physics_co2_proxy_kg, isBaseline);

            return (
              <div
                key={optId}
                className={`rounded-[var(--radius-control)] border p-3 ${
                  isGuarded
                    ? 'border-[var(--brand)] bg-[var(--brand-soft)]/35'
                    : 'border-[var(--line)] bg-[var(--surface)]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[14px] font-semibold text-[var(--ink)]">{OPTION_LABELS[optId]}</span>
                    {isGuarded && <StatusBadge tone="brand">Guarded</StatusBadge>}
                  </div>
                  <StatusBadge tone="danger">{row.actual_decision}</StatusBadge>
                </div>

                <dl className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
                  <div>
                    <dt className="text-[var(--ink-muted)]">Full (no transfer)</dt>
                    <dd className="tabular-nums font-semibold text-[var(--ink)]">
                      {formatHorizonHours(row.physics_full_h)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--ink-muted)]">First discharge</dt>
                    <dd className="tabular-nums font-semibold text-[var(--ink)]">
                      {formatHorizonHours(row.physics_release_h)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--ink-muted)]">Blocked equiv.</dt>
                    <dd className="tabular-nums font-semibold text-[var(--ink)]">
                      {row.physics_blocked_h.toFixed(2)} h
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--ink-muted)]">Delta Cost / CO2</dt>
                    <dd className="tabular-nums font-semibold text-[var(--ink)]">
                      {formatSignedDelta(deltaCost, 2, 'M')} / {formatSignedDelta(deltaCo2, 1, 'kg')}
                    </dd>
                  </div>
                </dl>
              </div>
            );
          })}
        </div>
      </section>

      <Disclosure title="Definitions & scope guardrails" summary="Terminology & 24 h cap">
        <ul className="m-0 list-disc space-y-1.5 pl-4 text-[14px] text-[var(--ink-secondary)]">
          <li>
            <strong>Time to full (no transfer):</strong> Synthetic time to nominal cap assuming zero discharge, censored at the 24 h horizon.
          </li>
          <li>
            <strong>First simulated discharge:</strong> Earliest simulated transfer start after planned ETA + 1.5 h setup inside hypothetical weather limits, not full unloading.
          </li>
          <li>
            <strong>Blocked inflow equivalent:</strong> Potential inflow rejected while full divided by inflow rate; not rig NPT.
          </li>
          <li>
            <strong>Actual decision: HOLD:</strong> All outputs belong to a synthetic sandbox; actual HSSE clearance is unknown.
          </li>
        </ul>
      </Disclosure>
    </>
  );

  return (
    <div className="space-y-2.5 pb-16 sm:pb-0">
      <RouteHeading
        title="Operations"
        subtitle="Scenario planning · 24 h capped horizon · Synthetic sandbox (no live rig telemetry)"
        actions={
          <button
            type="button"
            disabled={isRunning || Boolean(validationError) || !draftParams}
            onClick={() => void runForecast()}
            className="hidden sm:inline-flex min-h-[40px] items-center gap-2 rounded-[var(--radius-control)] bg-[var(--brand)] px-4 py-1.5 text-[14px] font-semibold text-white hover:bg-[var(--brand-hover)] disabled:opacity-55"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>{isRunning ? 'Running forecast...' : 'Run forecast'}</span>
          </button>
        }
      />

      {/* Glass surface 2 of max 2 (R-10): Consolidated scenario toolbar with secondary actions menu */}
      <section
        aria-label="Scenario preset and input controls"
        className="glass-surface relative z-20 flex flex-col gap-2 rounded-[var(--radius-panel)] border px-2.5 py-2 sm:px-3.5 md:flex-row md:items-center md:justify-between"
      >
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <label htmlFor="preset-select" className="hidden sm:inline shrink-0 text-xs font-semibold text-[var(--ink-secondary)]">
            Preset
          </label>
          <select
            id="preset-select"
            aria-label="Scenario preset"
            value={selectedPresetChoice}
            onChange={(e) => setSelectedPresetChoice(e.target.value)}
            className="min-h-[42px] sm:min-h-[38px] min-w-0 flex-1 basis-[210px] sm:flex-initial sm:min-w-[260px] max-w-full rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] px-2.5 py-1 text-[13.5px] font-medium text-[var(--ink)]"
          >
            {presets.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => loadPreset(selectedPresetChoice)}
            className="inline-flex min-h-[42px] sm:min-h-[38px] shrink-0 items-center whitespace-nowrap rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1 text-[13px] font-semibold text-[var(--ink)] hover:border-[var(--control-line)] hover:bg-[var(--surface-subtle)]"
          >
            Load preset
          </button>
          <span
            className={`hidden md:inline text-xs font-medium ${
              isStale || presetSelectedDiffers ? 'text-[var(--warning)]' : 'text-[var(--ink-muted)]'
            }`}
          >
            {draftStateText}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 sm:justify-end">
          <span
            className={`text-xs font-medium md:hidden ${
              isStale || presetSelectedDiffers ? 'text-[var(--warning)]' : 'text-[var(--ink-muted)]'
            }`}
          >
            {draftStateText}
          </span>

          <div className="flex items-center gap-1.5">
            {!dockedEditor && (
              <ScenarioEditorSheet
                open={sheetOpen}
                onOpenChange={setSheetOpen}
                triggerClassName="hidden sm:inline-flex"
              />
            )}

            {/* Secondary actions menu holding Reset, Import JSON, and Dock editor */}
            <div ref={actionsMenuRef} className="relative">
              <button
                ref={actionsTriggerRef}
                type="button"
                aria-haspopup="menu"
                aria-expanded={actionsMenuOpen}
                onClick={() => setActionsMenuOpen((v) => !v)}
                className="inline-flex min-h-[42px] sm:min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1 text-[13px] font-semibold text-[var(--ink)] hover:border-[var(--control-line)] hover:bg-[var(--surface-subtle)]"
              >
                <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                <span>More actions</span>
              </button>

              {actionsMenuOpen && (
                <div
                  role="menu"
                  aria-label="Secondary scenario actions"
                  className="absolute right-0 top-full z-40 mt-1.5 w-52 rounded-[var(--radius-control)] border border-[var(--line)] bg-[var(--surface)] p-1.5 shadow-[var(--shadow-overlay)]"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      resetToPreset();
                      setActionsMenuOpen(false);
                    }}
                    className="flex min-h-[40px] w-full items-center gap-2 rounded-[6px] px-3 py-1.5 text-left text-[13px] font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                  >
                    <RotateCcw className="h-4 w-4 text-[var(--ink-secondary)]" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setActionsMenuOpen(false);
                      setImportOpen(true);
                    }}
                    className="flex min-h-[40px] w-full items-center gap-2 rounded-[6px] px-3 py-1.5 text-left text-[13px] font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                  >
                    <Upload className="h-4 w-4 text-[var(--ink-secondary)]" aria-hidden="true" />
                    <span>Import JSON</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setDockedEditor((v) => !v);
                      setActionsMenuOpen(false);
                    }}
                    className="hidden xl:flex min-h-[40px] w-full items-center gap-2 rounded-[6px] px-3 py-1.5 text-left text-[13px] font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                  >
                    {dockedEditor ? (
                      <PanelRightClose className="h-4 w-4 text-[var(--ink-secondary)]" aria-hidden="true" />
                    ) : (
                      <PanelRightOpen className="h-4 w-4 text-[var(--ink-secondary)]" aria-hidden="true" />
                    )}
                    <span>{dockedEditor ? 'Collapse editor' : 'Dock editor'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Import 20-key JSON Modal (launched from secondary actions menu) */}
      <Dialog.Root open={importOpen} onOpenChange={setImportOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-[rgba(19,38,58,0.38)]" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius-panel)] border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-overlay)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <Dialog.Title className="text-[18px] font-semibold text-[var(--ink)]">
                  Import 20-key scenario JSON
                </Dialog.Title>
                <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                  Accepts exact 20-key engine objects or exported snapshot files containing an &quot;input&quot; object.
                </p>
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close import dialog"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] border border-[var(--line)] text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </Dialog.Close>
            </div>

            <form onSubmit={handleImportSubmit} className="mt-4 space-y-3">
              <div>
                <label htmlFor="import-file" className="block text-xs font-semibold text-[var(--ink)]">
                  Load from file
                </label>
                <input
                  id="import-file"
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => void handleImportFile(e)}
                  className="mt-1 block w-full text-xs text-[var(--ink-secondary)]"
                />
              </div>
              <div>
                <label htmlFor="import-json-textarea" className="block text-xs font-semibold text-[var(--ink)]">
                  Or paste JSON payload
                </label>
                <textarea
                  id="import-json-textarea"
                  rows={8}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder='{"diam": 12.25, "rop": 18.4, ...}'
                  className="font-mono-id mt-1 w-full rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] p-3 text-xs text-[var(--ink)]"
                />
              </div>
              {importError && (
                <div
                  role="alert"
                  className="rounded-[var(--radius-control)] border border-[var(--danger-line)] bg-[var(--danger-soft)] p-3 text-xs font-medium text-[var(--danger)]"
                >
                  {importError}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <Dialog.Close asChild>
                  <button
                    type="button"
                    className="min-h-[44px] rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] px-4 py-2 text-[14px] font-semibold text-[var(--ink)]"
                  >
                    Cancel
                  </button>
                </Dialog.Close>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-[var(--radius-control)] bg-[var(--brand)] px-4 py-2 text-[14px] font-semibold text-white hover:bg-[var(--brand-hover)]"
                >
                  Validate &amp; load draft
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Action / Stale / Error notices */}
      {lastActionNote && !forecastError && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-control)] border border-[var(--brand-line)] bg-[var(--brand-soft)] px-4 py-2 text-[13px] text-[var(--brand)]"
        >
          <span>{lastActionNote}</span>
          <button
            type="button"
            onClick={clearActionNote}
            className="text-xs font-semibold underline hover:no-underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {forecastError && (
        <div
          role="alert"
          className="flex flex-wrap items-start justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--danger-line)] bg-[var(--danger-soft)] px-4 py-2.5 text-[14px] text-[var(--danger)]"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Forecast execution blocked or failed: {forecastError}</p>
              {lastRun && (
                <p className="mt-0.5 text-xs">
                  Previous run ({formatUtcTimestamp(lastRun.evaluated_at_utc)}) is preserved below and marked stale.
                </p>
              )}
            </div>
          </div>
          {!validationError && (
            <button
              type="button"
              onClick={() => void runForecast()}
              className="min-h-[38px] rounded-[var(--radius-control)] border border-[var(--danger)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--danger)]"
            >
              Retry run
            </button>
          )}
        </div>
      )}

      {isStale && !forecastError && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--warning-line)] bg-[var(--warning-soft)] px-4 py-2 text-[13px] font-medium text-[var(--warning)]"
        >
          <span>
            Stale result: draft parameters differ from last evaluated run ({formatUtcTimestamp(lastRun?.evaluated_at_utc)}).
          </span>
          <button
            type="button"
            disabled={isRunning || Boolean(validationError)}
            onClick={() => void runForecast()}
            className="min-h-[36px] rounded-[var(--radius-control)] bg-[var(--warning)] px-3 py-1 text-xs font-semibold text-white disabled:opacity-50"
          >
            Run updated draft
          </button>
        </div>
      )}

      {/* Unified Outlook Deck: Risk strip + hairline-divided 4-KPI band (zero nested cards) */}
      {result && baseline && draftParams && (
        <section
          aria-label="Scenario risk summary"
          className={`panel-surface overflow-hidden ${isStale ? 'opacity-95' : ''}`}
        >
          <div className="flex flex-col gap-2.5 px-3.5 py-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4 sm:px-4 sm:py-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge
                  tone={result.risk4.guarded_alert ? 'danger' : 'brand'}
                  icon={result.risk4.guarded_alert ? 'alert' : 'info'}
                >
                  {formatAlertState(result.risk4.guarded_alert)}
                </StatusBadge>
                {result.outside_training_marginal_range.length > 0 ? (
                  <StatusBadge tone="warning" icon="warning">
                    Outside support ({result.outside_training_marginal_range.length} keys) · Physics fallback
                  </StatusBadge>
                ) : (
                  <span className="text-xs font-medium text-[var(--ink-secondary)]">
                    Inside F15 marginal bounds
                  </span>
                )}
                {isStale && <StatusBadge tone="warning">Stale output</StatusBadge>}
              </div>

              <h2 className="mt-1.5 text-[17px] sm:text-[18px] font-semibold leading-[1.25] tracking-[-0.015em] text-[var(--ink)]">
                {fullPrecedesRelease
                  ? 'Storage projected to fill before first simulated discharge'
                  : 'First simulated discharge precedes projected no-transfer fill'}
              </h2>
              <p className="mt-0.5 text-[14px] leading-[1.4] text-[var(--ink-secondary)]">
                {pointGap ? (
                  <>
                    Point-estimate gap:{' '}
                    <strong className="tabular-nums text-[var(--ink)]">{pointGap.text}</strong> (discharge minus full; not rig downtime).{' '}
                  </>
                ) : (
                  'No pre-discharge tank exhaustion gap in baseline physics. '
                )}
                <Link to="/forecast" className="font-semibold text-[var(--brand)] underline hover:no-underline">
                  Inspect model support &amp; score ({formatScore(result.risk4.ai_score_uncalibrated_research)})
                </Link>
              </p>
            </div>

            {/* Synthetic fill ratio meter: compact inline strip on mobile, right-docked meter on sm+ */}
            <div className="w-full sm:w-[230px] shrink-0 rounded-[var(--radius-control)] border border-[var(--line)] bg-[var(--surface-subtle)] px-2.5 py-1.5 sm:py-2">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="font-semibold text-[var(--ink)]">Synthetic fill</span>
                <span className="tabular-nums font-semibold text-[var(--ink)]">
                  {draftParams.fill.toFixed(2)} / {draftParams.cap.toFixed(2)} m3
                  <span className="ml-1 font-normal text-[var(--ink-muted)] sm:hidden">
                    ({fillRatioPct.toFixed(1)}%)
                  </span>
                </span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={Math.round(fillRatioPct)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Scenario synthetic fill ratio"
                className="mt-1 h-1.5 sm:h-2 w-full overflow-hidden rounded-full bg-[var(--line)]"
              >
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${fillRatioPct}%`,
                    backgroundColor: fillRatioPct >= 80 ? 'var(--danger)' : 'var(--physics)',
                  }}
                />
              </div>
              <p className="mt-1 hidden text-xs text-[var(--ink-muted)] sm:block">
                {fillRatioPct.toFixed(1)}% synthetic ratio (not live telemetry)
              </p>
            </div>
          </div>

          {/* Hairline-divided KPI Band: 2-col on mobile >=360px, 4-col on lg+ */}
          <div className="kpi-band-bg grid grid-cols-1 border-t border-[var(--line)] min-[360px]:grid-cols-2 lg:grid-cols-4">
            <div
              data-testid="ops-first-kpi"
              className="border-b border-[var(--line)] px-3 py-2 min-[360px]:border-r sm:px-4 sm:py-2.5 lg:border-b-0"
            >
              <p className="text-xs font-semibold text-[var(--ink-muted)]">Time to full (no transfer)</p>
              <p className="tabular-nums mt-0.5 text-[32px] xl:text-[34px] font-semibold leading-[1.1] tracking-[-0.025em] text-[var(--physics)]">
                {isCapped24h(baseline.physics_full_h) ? (
                  <>
                    24.00 h{' '}
                    <span className="align-middle text-xs font-semibold text-[var(--ink-secondary)]">(capped)</span>
                  </>
                ) : (
                  formatHorizonHours(baseline.physics_full_h)
                )}
              </p>
              <p className="tabular-nums mt-0.5 text-xs text-[var(--ink-secondary)]">
                90th synth. range: {baseline.full_validation_error_band_h[0].toFixed(2)} to{' '}
                {baseline.full_validation_error_band_h[1].toFixed(2)} h
              </p>
            </div>

            <div className="border-b border-[var(--line)] px-3 py-2 sm:px-4 sm:py-2.5 lg:border-r lg:border-b-0">
              <p className="text-xs font-semibold text-[var(--ink-muted)]">First simulated discharge</p>
              <p className="tabular-nums mt-0.5 text-[32px] xl:text-[34px] font-semibold leading-[1.1] tracking-[-0.025em] text-[var(--discharge)]">
                {isCapped24h(baseline.physics_release_h) ? (
                  <>
                    24.00 h{' '}
                    <span className="align-middle text-xs font-semibold text-[var(--ink-secondary)]">(capped)</span>
                  </>
                ) : (
                  formatHorizonHours(baseline.physics_release_h)
                )}
              </p>
              <p className="tabular-nums mt-0.5 text-xs text-[var(--ink-secondary)]">
                90th synth. range: {baseline.release_validation_error_band_h[0].toFixed(2)} to{' '}
                {baseline.release_validation_error_band_h[1].toFixed(2)} h
              </p>
            </div>

            <div className="border-b border-[var(--line)] px-3 py-2 min-[360px]:border-b-0 min-[360px]:border-r sm:px-4 sm:py-2.5">
              <p className="text-xs font-semibold text-[var(--ink-muted)]">Blocked inflow equiv.</p>
              <p className="tabular-nums mt-0.5 text-[32px] xl:text-[34px] font-semibold leading-[1.1] tracking-[-0.025em] text-[var(--ink)]">
                {baseline.physics_blocked_h.toFixed(2)} h
              </p>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                Rejected inflow / rate (not rig NPT)
              </p>
            </div>

            <div className="px-3 py-2 sm:px-4 sm:py-2.5">
              <p className="text-xs font-semibold text-[var(--ink-muted)]">Guarded sandbox pick</p>
              <p className="mt-1 text-[17px] sm:text-[18px] font-semibold leading-[1.25] text-[var(--brand)]">
                {OPTION_LABELS[result.guarded_sandbox_option]}
              </p>
              <p className="tabular-nums mt-0.5 text-xs text-[var(--ink-secondary)]">
                Delta Cost{' '}
                {guardedOpt
                  ? formatSignedDelta(
                      optionDelta(
                        guardedOpt.physics_cost_proxy_million,
                        baseline.physics_cost_proxy_million,
                        result.guarded_sandbox_option === 'baseline'
                      ),
                      2,
                      'M IDR'
                    )
                  : '0.00 M IDR'}{' '}
                · Actual: HOLD
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Main layout: full-width timeline & table by default, or 8/4 when editor is docked */}
      {dockedEditor ? (
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-12">
          <div className="min-w-0 space-y-2.5 xl:col-span-8">{analysisStack}</div>
          <aside className="hidden xl:block xl:col-span-4 space-y-3">
            <section className="panel-surface overflow-hidden">
              <div className="panel-head-strip px-4 py-3">
                <h2 className="text-[17px] font-semibold text-[var(--ink)]">Scenario inputs (20 keys)</h2>
                <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                  Exact draft precision preserved; click Run forecast above to evaluate.
                </p>
              </div>
              <div className="p-4">
                <ScenarioEditorBody hideRunButton />
              </div>
            </section>
          </aside>
        </div>
      ) : (
        <div className="space-y-2.5">{analysisStack}</div>
      )}

      {/* Mobile sticky primary action bar (<640px): solid opaque surface */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-[var(--line)] bg-[var(--surface)] px-3 py-2 shadow-[0_-4px_12px_rgba(19,38,58,0.06)] sm:hidden">
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 text-[13px] font-semibold text-[var(--ink)]"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>Edit</span>
        </button>
        <button
          type="button"
          disabled={isRunning || Boolean(validationError) || !draftParams}
          onClick={() => void runForecast()}
          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-[var(--brand)] px-4 py-2 text-[14px] font-semibold text-white hover:bg-[var(--brand-hover)] disabled:opacity-55"
        >
          <Play className="h-4 w-4" aria-hidden="true" />
          <span>{isRunning ? 'Running forecast...' : 'Run forecast'}</span>
        </button>
      </div>
    </div>
  );
};
