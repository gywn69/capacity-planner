import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import type * as echarts from 'echarts';
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Play,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { useScenario, validateDraftParams } from '../context/ScenarioContext';
import { BASE_AXIS, BASE_TEXT_STYLE, BASE_TOOLTIP, CHART_COLORS } from '../lib/chartTheme';
import {
  formatHorizonHours,
  formatHours,
  formatScore,
  formatSignedDelta,
  formatUtcTimestamp,
  OPTION_LABELS,
  OPTION_SHORT_LABELS,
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
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [showResidualBands, setShowResidualBands] = useState(true);
  const [expandedOptions, setExpandedOptions] = useState<Record<string, boolean>>({});
  const [showMobileFullTable, setShowMobileFullTable] = useState(false);

  // Sync dropdown selector when preset changes externally
  React.useEffect(() => {
    setSelectedPresetChoice(activePresetId);
  }, [activePresetId]);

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
    const fullPoints = lanes.map((o, idx) => ({
      value: [o.physics_full_h, idx],
      option: o.option,
      band: o.full_validation_error_band_h,
    }));
    const releasePoints = lanes.map((o, idx) => ({
      value: [o.physics_release_h, idx],
      option: o.option,
      band: o.release_validation_error_band_h,
    }));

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
        const height = 10;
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
      textStyle: BASE_TEXT_STYLE,
      grid: { left: 108, right: 28, top: 44, bottom: 42, containLabel: false },
      tooltip: {
        ...BASE_TOOLTIP,
        trigger: 'item',
        formatter: (raw: { seriesName?: string; data?: { value?: [number, number]; band?: [number, number]; option?: OptionId } | Array<number | string> }) => {
          if (!raw.data) return '';
          if (Array.isArray(raw.data)) {
            const lo = Number(raw.data[1]).toFixed(2);
            const hi = Number(raw.data[2]).toFixed(2);
            const optId = raw.data[3] as OptionId;
            return `<strong>${OPTION_LABELS[optId]}</strong><br/>${raw.seriesName}: ${lo} h to ${hi} h<br/><span style="color:#52677B">90th percentile historical validation residual range (not CI)</span>`;
          }
          const val = raw.data.value?.[0] ?? 0;
          const optId = raw.data.option as OptionId;
          const band = raw.data.band;
          return `<strong>${OPTION_LABELS[optId]}</strong><br/>${raw.seriesName}: <b>${formatHorizonHours(val)}</b>${
            band ? `<br/>Residual band: [${band[0].toFixed(2)}, ${band[1].toFixed(2)}] h` : ''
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
        nameGap: 26,
        axisLabel: { color: CHART_COLORS.inkSecondary, formatter: '{value} h' },
      },
      yAxis: {
        ...BASE_AXIS,
        type: 'category',
        data: laneNames,
        splitLine: { show: false },
        axisLabel: { color: CHART_COLORS.ink, fontWeight: 600, fontSize: 12 },
      },
      series: [
        ...(showResidualBands
          ? [
              makeBandSeries(
                'Full residual band',
                fullBandData,
                -7,
                CHART_COLORS.physicsFill,
                CHART_COLORS.physicsBorder
              ),
              makeBandSeries(
                'Discharge residual band',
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
          symbolSize: 11,
          z: 5,
          itemStyle: {
            color: CHART_COLORS.physics,
            borderColor: '#FFFFFF',
            borderWidth: 1.5,
          },
          data: fullPoints.map((p) => ({
            ...p,
            value: [p.value[0], p.value[1]],
            symbolOffset: [0, showResidualBands ? -7 : 0],
          })),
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
                  distance: 6,
                  formatter: '4 h threshold',
                  color: CHART_COLORS.danger,
                  fontWeight: 600,
                  fontSize: 11,
                },
              },
              {
                xAxis: 24,
                lineStyle: { color: CHART_COLORS.inkMuted, type: 'dotted', width: 1.5 },
                label: {
                  show: true,
                  position: 'end',
                  rotate: 0,
                  distance: 6,
                  align: 'right',
                  formatter: '24 h cap',
                  color: CHART_COLORS.inkSecondary,
                  fontWeight: 600,
                  fontSize: 11,
                },
              },
            ],
          },
        },
        {
          name: 'First simulated discharge',
          type: 'scatter',
          symbol: 'diamond',
          symbolSize: 12,
          z: 6,
          itemStyle: {
            color: CHART_COLORS.discharge,
            borderColor: '#FFFFFF',
            borderWidth: 1.5,
          },
          data: releasePoints.map((p) => ({
            ...p,
            value: [p.value[0], p.value[1]],
            symbolOffset: [0, showResidualBands ? 7 : 0],
          })),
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
      <div className="space-y-5">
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
      <div className="space-y-5">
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

  return (
    <div className="space-y-5">
      <RouteHeading
        title="Operations"
        subtitle="Scenario planning · 24 h horizon · Synthetic sandbox (no live rig telemetry)"
        actions={
          <button
            type="button"
            disabled={isRunning || Boolean(validationError) || !draftParams}
            onClick={() => void runForecast()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-control)] bg-[var(--brand)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-hover)] disabled:opacity-55"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>{isRunning ? 'Running forecast...' : 'Run forecast'}</span>
          </button>
        }
      />

      {/* Compact preset & scenario action toolbar */}
      <section
        aria-label="Scenario preset and import controls"
        className="glass-surface flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-panel)] border px-4 py-3"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <label htmlFor="preset-select" className="text-xs font-semibold text-[var(--ink-secondary)]">
            Preset
          </label>
          <select
            id="preset-select"
            value={selectedPresetChoice}
            onChange={(e) => setSelectedPresetChoice(e.target.value)}
            className="min-h-[44px] max-w-full rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] px-3 py-1.5 text-sm font-medium text-[var(--ink)]"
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
            className="inline-flex min-h-[44px] items-center rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] px-3.5 py-2 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
          >
            Load preset
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ScenarioEditorSheet open={sheetOpen} onOpenChange={setSheetOpen} />
          <button
            type="button"
            onClick={resetToPreset}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] px-3.5 py-2 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset</span>
          </button>

          <Dialog.Root open={importOpen} onOpenChange={setImportOpen}>
            <Dialog.Trigger asChild>
              <button
                type="button"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] px-3.5 py-2 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>Import JSON</span>
              </button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-40 bg-[rgba(19,38,58,0.35)]" />
              <Dialog.Content
                aria-describedby={undefined}
                className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius-panel)] border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-overlay)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Dialog.Title className="text-lg font-semibold text-[var(--ink)]">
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
                      className="rounded-[var(--radius-control)] border border-[#E7B6BC] bg-[var(--danger-soft)] p-3 text-xs font-medium text-[var(--danger)]"
                    >
                      {importError}
                    </div>
                  )}
                  <div className="flex justify-end gap-2 pt-2">
                    <Dialog.Close asChild>
                      <button
                        type="button"
                        className="min-h-[44px] rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold text-[var(--ink)]"
                      >
                        Cancel
                      </button>
                    </Dialog.Close>
                    <button
                      type="submit"
                      className="min-h-[44px] rounded-[var(--radius-control)] bg-[var(--brand)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--brand-hover)]"
                    >
                      Validate & load draft
                    </button>
                  </div>
                </form>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </section>

      {/* Action / Stale / Error notices */}
      {lastActionNote && !forecastError && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-control)] border border-[#B7DDE3] bg-[var(--brand-soft)] px-4 py-2.5 text-sm text-[var(--brand)]"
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
          className="flex flex-wrap items-start justify-between gap-3 rounded-[var(--radius-control)] border border-[#E7B6BC] bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Forecast execution blocked or failed: {forecastError}</p>
              {lastRun && (
                <p className="mt-0.5 text-xs">
                  Previous successful run ({formatUtcTimestamp(lastRun.evaluated_at_utc)}) is preserved below and marked stale. Fix inputs before re-running.
                </p>
              )}
            </div>
          </div>
          {!validationError && (
            <button
              type="button"
              onClick={() => void runForecast()}
              className="min-h-[40px] rounded-[var(--radius-control)] border border-[var(--danger)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--danger)]"
            >
              Retry run
            </button>
          )}
        </div>
      )}

      {isStale && !forecastError && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[#E9C98E] bg-[var(--warning-soft)] px-4 py-2.5 text-sm font-medium text-[var(--warning)]"
        >
          <span>
            Stale result: draft parameters differ from last evaluated run ({formatUtcTimestamp(lastRun?.evaluated_at_utc)}). Click Run forecast to update outputs.
          </span>
          <button
            type="button"
            disabled={isRunning || Boolean(validationError)}
            onClick={() => void runForecast()}
            className="min-h-[38px] rounded-[var(--radius-control)] bg-[var(--warning)] px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
          >
            Run updated draft
          </button>
        </div>
      )}

      {/* Risk statement & support bar */}
      {result && baseline && draftParams && (
        <section
          aria-label="Scenario risk summary"
          className={`panel-surface p-5 ${isStale ? 'opacity-90' : ''}`}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone={result.risk4.guarded_alert ? 'danger' : 'brand'} icon={result.risk4.guarded_alert ? 'alert' : 'info'}>
                  {result.risk4.guarded_alert ? '4 h t0 risk alert: ACTIVE' : '4 h t0 risk alert: Clear'}
                </StatusBadge>
                <StatusBadge tone={result.outside_training_marginal_range.length > 0 ? 'warning' : 'brand'} icon="info">
                  {result.outside_training_marginal_range.length > 0
                    ? `Out of support (${result.outside_training_marginal_range.length} keys) · Physics fallback`
                    : 'Inside F15 marginal training bounds'}
                </StatusBadge>
                <StatusBadge tone="danger" icon="alert">
                  Actual decision: HOLD (HSSE unknown)
                </StatusBadge>
                {isStale && <StatusBadge tone="warning">Stale output</StatusBadge>}
              </div>

              <h2 className="mt-3 text-lg font-semibold text-[var(--ink)]">
                {fullPrecedesRelease
                  ? 'Storage projected to fill before first simulated discharge'
                  : 'First simulated discharge precedes projected no-transfer fill'}
              </h2>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                Baseline physics projects no-transfer full at{' '}
                <strong className="tabular-nums text-[var(--ink)]">
                  {formatHorizonHours(baseline.physics_full_h)}
                </strong>{' '}
                versus first simulated discharge at{' '}
                <strong className="tabular-nums text-[var(--ink)]">
                  {formatHorizonHours(baseline.physics_release_h)}
                </strong>
                {fullPrecedesRelease
                  ? ` (point-estimate separation ${formatHours(baseline.physics_release_h - baseline.physics_full_h)}; not rig downtime).`
                  : '.'}{' '}
                <Link to="/forecast" className="font-semibold text-[var(--brand)] underline hover:no-underline">
                  Inspect model support &amp; score ({formatScore(result.risk4.ai_score_uncalibrated_research)})
                </Link>
              </p>
            </div>

            {/* Synthetic current fill/cap bar */}
            <div className="w-full sm:w-[240px] shrink-0 rounded-[var(--radius-control)] border border-[var(--line)] bg-[var(--surface-subtle)] p-3">
              <div className="flex items-baseline justify-between text-xs">
                <span className="font-semibold text-[var(--ink)]">Scenario fill / cap</span>
                <span className="tabular-nums font-semibold text-[var(--ink)]">
                  {draftParams.fill.toFixed(2)} / {draftParams.cap.toFixed(2)} m3
                </span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={Math.round(fillRatioPct)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Scenario synthetic fill ratio"
                className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[var(--line)]"
              >
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${fillRatioPct}%`,
                    backgroundColor: fillRatioPct >= 80 ? 'var(--danger)' : 'var(--physics)',
                  }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
                {fillRatioPct.toFixed(1)}% synthetic initial ratio (not live tank telemetry)
              </p>
            </div>
          </div>

          {/* 4-Metric Strip */}
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="subtle-surface p-3.5">
              <p className="text-xs font-semibold text-[var(--ink-muted)]">Time to full (no transfer)</p>
              <p className="tabular-nums mt-1 text-[28px] font-semibold leading-tight text-[var(--physics)]">
                {formatHorizonHours(baseline.physics_full_h)}
              </p>
              <p className="tabular-nums mt-1 text-xs text-[var(--ink-secondary)]">
                90th residual band: {baseline.full_validation_error_band_h[0].toFixed(2)} to{' '}
                {baseline.full_validation_error_band_h[1].toFixed(2)} h
              </p>
            </div>

            <div className="subtle-surface p-3.5">
              <p className="text-xs font-semibold text-[var(--ink-muted)]">First simulated discharge</p>
              <p className="tabular-nums mt-1 text-[28px] font-semibold leading-tight text-[var(--discharge)]">
                {formatHorizonHours(baseline.physics_release_h)}
              </p>
              <p className="tabular-nums mt-1 text-xs text-[var(--ink-secondary)]">
                90th residual band: {baseline.release_validation_error_band_h[0].toFixed(2)} to{' '}
                {baseline.release_validation_error_band_h[1].toFixed(2)} h
              </p>
            </div>

            <div className="subtle-surface p-3.5">
              <p className="text-xs font-semibold text-[var(--ink-muted)]">Blocked inflow equivalent</p>
              <p className="tabular-nums mt-1 text-[28px] font-semibold leading-tight text-[var(--ink)]">
                {baseline.physics_blocked_h.toFixed(2)} h
              </p>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                Rejected potential inflow / rate (not rig NPT)
              </p>
            </div>

            <div className="subtle-surface p-3.5">
              <p className="text-xs font-semibold text-[var(--ink-muted)]">Guarded sandbox pick</p>
              <p className="mt-1 text-xl font-semibold leading-snug text-[var(--brand)]">
                {OPTION_LABELS[result.guarded_sandbox_option]}
              </p>
              <p className="tabular-nums mt-1 text-xs text-[var(--ink-secondary)]">
                Delta cost:{' '}
                {guardedOpt
                  ? formatSignedDelta(
                      guardedOpt.physics_cost_proxy_million - baseline.physics_cost_proxy_million,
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

      {/* Main 12-col layout: 8 analysis + 4 scenario editor */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="min-w-0 space-y-6 xl:col-span-8">
          {result && baseline && (
            <>
              <ChartFrame
                title="Event comparison timeline (0 to 24 h horizon)"
                caption="Physics estimates across all four response options. Full means no-transfer exhaustion; first discharge requires ETA + 1.5 h setup inside weather limits."
                sourceFootnote="Source: Frozen Phase 6 discrete simulator (15-min step, 24 h cap). Residual bands depict 90th-percentile historical validation residuals (+/-2.95 h full, +/-14.00 h release), not confidence intervals."
                option={timelineOption}
                height={310}
                headerActions={
                  <button
                    type="button"
                    aria-pressed={showResidualBands}
                    onClick={() => setShowResidualBands((v) => !v)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                  >
                    <span>{showResidualBands ? 'Hide residual bands' : 'Show residual bands'}</span>
                  </button>
                }
                legendContent={
                  <>
                    <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ink)]">
                      <span
                        aria-hidden="true"
                        className="inline-block h-3 w-3 rounded-full bg-[var(--physics)]"
                      />
                      Time to full (no transfer)
                    </span>
                    <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ink)]">
                      <span
                        aria-hidden="true"
                        className="inline-block h-2.5 w-2.5 rotate-45 bg-[var(--discharge)]"
                      />
                      First simulated discharge
                    </span>
                    {showResidualBands && (
                      <>
                        <span className="inline-flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
                          <span
                            aria-hidden="true"
                            className="inline-block h-3 w-5 rounded border border-[rgba(8,120,138,0.55)] bg-[rgba(8,120,138,0.16)]"
                          />
                          Full 90th residual range
                        </span>
                        <span className="inline-flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
                          <span
                            aria-hidden="true"
                            className="inline-block h-3 w-5 rounded border border-[rgba(148,96,11,0.55)] bg-[rgba(148,96,11,0.15)]"
                          />
                          Discharge 90th residual range
                        </span>
                      </>
                    )}
                  </>
                }
                fallbackTable={
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Option</th>
                        <th className="px-3 py-2 font-semibold">Time to full</th>
                        <th className="px-3 py-2 font-semibold">Full residual band</th>
                        <th className="px-3 py-2 font-semibold">First discharge</th>
                        <th className="px-3 py-2 font-semibold">Discharge residual band</th>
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

              {/* Guarded option action callout */}
              <div className="panel-surface flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                <div>
                  <p className="text-xs font-semibold text-[var(--ink-muted)]">Locked policy selection</p>
                  <p className="mt-0.5 text-base font-semibold text-[var(--ink)]">
                    Guarded sandbox pick: {OPTION_LABELS[result.guarded_sandbox_option]}
                    {guardedOpt && (
                      <span className="tabular-nums ml-2 text-sm font-medium text-[var(--brand)]">
                        (Delta Cost{' '}
                        {formatSignedDelta(
                          guardedOpt.physics_cost_proxy_million - baseline.physics_cost_proxy_million,
                          2,
                          'M IDR'
                        )}
                        , Delta CO2{' '}
                        {formatSignedDelta(
                          guardedOpt.physics_co2_proxy_kg - baseline.physics_co2_proxy_kg,
                          1,
                          'kg'
                        )}
                        )
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                    Policy switch active: {result.ai_policy_switch ? 'Yes' : 'No (physics selection retained)'} · Actual operational status remains HOLD.
                  </p>
                </div>
                <Link
                  to="/decisions"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-control)] border border-[var(--brand)] bg-[var(--brand-soft)] px-4 py-2 text-sm font-semibold text-[var(--brand)] hover:bg-[#d5eaee]"
                >
                  <span>Compare Pareto &amp; HSSE</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </>
          )}
        </div>

        {/* Desktop Right Rail Scenario Editor (>=1280px) */}
        <aside className="hidden xl:block xl:col-span-4 space-y-5">
          <section className="panel-surface p-5">
            <div className="border-b border-[var(--line)] pb-3 mb-4">
              <h2 className="text-base font-semibold text-[var(--ink)]">Scenario inputs (20 keys)</h2>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                Exact floating-point draft precision preserved; values formatted for readability.
              </p>
            </div>
            <ScenarioEditorBody />
          </section>

          <Disclosure title="Definitions & scope guardrails" summary="Terminology & 24 h cap">
            <ul className="m-0 list-disc space-y-1.5 pl-4 text-xs text-[var(--ink-secondary)]">
              <li>
                <strong>Time-to-full (no transfer):</strong> Synthetic time to nominal cap assuming zero discharge, capped at 24 h.
              </li>
              <li>
                <strong>First simulated discharge:</strong> Earliest simulated transfer start after ETA + 1.5 h setup inside hypothetical weather limits, not full unloading.
              </li>
              <li>
                <strong>Blocked inflow equivalent:</strong> Potential inflow rejected while full divided by inflow rate; not rig NPT.
              </li>
              <li>
                <strong>Actual decision: HOLD:</strong> All outputs belong to a synthetic sandbox; actual HSSE clearance is unknown.
              </li>
            </ul>
          </Disclosure>
        </aside>
      </div>

      {/* Full-width Response Comparison below the 8/4 timeline+editor grid so all 10 columns fit cleanly on laptop & desktop */}
      {result && baseline && (
        <section className="panel-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[var(--ink)]">
                Response comparison (4 matched options)
              </h2>
              <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">
                Negative deltas indicate proxy reduction relative to Baseline Schedule (Delta = option minus baseline; Baseline delta is 0).
              </p>
            </div>
                  <button
                    type="button"
                    onClick={() => setShowMobileFullTable((v) => !v)}
                    className="inline-flex min-h-[38px] items-center rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] lg:hidden"
                  >
                    {showMobileFullTable ? 'Show summary cards' : 'Show full table'}
                  </button>
                </div>

                {/* Desktop table (full width on >=1024px so all columns fit cleanly without clipping) */}
                <div
                  className={`mt-4 overflow-x-auto rounded-[var(--radius-control)] border border-[var(--line)] ${
                    showMobileFullTable ? 'block' : 'hidden lg:block'
                  }`}
                >
                  <table className="w-full min-w-[700px] border-collapse text-left text-[13px]">
                    <thead className="bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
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
                        const deltaCost = isBaseline
                          ? 0
                          : row.physics_cost_proxy_million - baseline.physics_cost_proxy_million;
                        const deltaCo2 = isBaseline
                          ? 0
                          : row.physics_co2_proxy_kg - baseline.physics_co2_proxy_kg;
                        const isExpanded = Boolean(expandedOptions[optId]);

                        return (
                          <React.Fragment key={optId}>
                            <tr
                              className={`border-t border-[var(--line)] ${
                                isGuarded ? 'bg-[var(--brand-soft)]/45' : 'bg-[var(--surface)]'
                              }`}
                            >
                              <td className="px-3 py-3 font-semibold text-[var(--ink)]">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span>{OPTION_LABELS[optId]}</span>
                                  {isGuarded && <StatusBadge tone="brand">Guarded pick</StatusBadge>}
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
                                  deltaCost < -1e-6
                                    ? 'text-[var(--success)]'
                                    : deltaCost > 1e-6
                                      ? 'text-[var(--danger)]'
                                      : 'text-[var(--ink-secondary)]'
                                }`}
                              >
                                {formatSignedDelta(deltaCost, 2, 'M')}
                              </td>
                              <td className="tabular-nums px-3 py-3 text-right">
                                {row.physics_co2_proxy_kg.toFixed(1)} kg
                              </td>
                              <td
                                className={`tabular-nums px-3 py-3 text-right font-semibold ${
                                  deltaCo2 < -1e-6
                                    ? 'text-[var(--success)]'
                                    : deltaCo2 > 1e-6
                                      ? 'text-[var(--danger)]'
                                      : 'text-[var(--ink-secondary)]'
                                }`}
                              >
                                {formatSignedDelta(deltaCo2, 1, 'kg')}
                              </td>
                              <td className="px-3 py-3">
                                <StatusBadge tone="danger">{row.actual_decision}</StatusBadge>
                              </td>
                              <td className="px-3 py-3 text-right">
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
                </div>

                {/* Mobile & tablet summary cards (<1024px) */}
                {!showMobileFullTable && (
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
                    {DISPLAY_ORDER.map((optId) => {
                      const row = optionsByName.get(optId);
                      if (!row) return null;
                      const isGuarded = result.guarded_sandbox_option === optId;
                      const isBaseline = optId === 'baseline';
                      const deltaCost = isBaseline
                        ? 0
                        : row.physics_cost_proxy_million - baseline.physics_cost_proxy_million;
                      const deltaCo2 = isBaseline
                        ? 0
                        : row.physics_co2_proxy_kg - baseline.physics_co2_proxy_kg;

                      return (
                        <div
                          key={optId}
                          className={`rounded-[var(--radius-control)] border p-3.5 ${
                            isGuarded
                              ? 'border-[var(--brand)] bg-[var(--brand-soft)]/35'
                              : 'border-[var(--line)] bg-[var(--surface)]'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-[var(--ink)]">
                                {OPTION_LABELS[optId]}
                              </span>
                              {isGuarded && <StatusBadge tone="brand">Guarded pick</StatusBadge>}
                            </div>
                            <StatusBadge tone="danger">{row.actual_decision}</StatusBadge>
                          </div>

                          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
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
                )}
        </section>
      )}
    </div>
  );
};
