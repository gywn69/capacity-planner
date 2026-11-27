import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type * as echarts from 'echarts';
import { RotateCcw, ZoomIn } from 'lucide-react';
import { useScenario } from '../context/ScenarioContext';
import { api } from '../lib/api';
import { BASE_AXIS, BASE_TEXT_STYLE, BASE_TOOLTIP, CHART_COLORS } from '../lib/chartTheme';
import { ChartFrame } from '../components/ui/ChartFrame';
import { EmptyErrorState } from '../components/ui/EmptyErrorState';
import { RouteHeading } from '../components/ui/RouteHeading';
import { StatusBadge } from '../components/ui/StatusBadge';
import { WellMap, type WellLocationRow } from '../components/metocean/WellMap';

interface MetoceanRow {
  case_id: string;
  time_utc: string;
  time_local: string;
  timestamp_ms: number;
  wow_minutes: number;
  logged_minutes: number;
  wind10_ms: number;
  wind_direction_deg: number;
  hs_m: number;
  metocean_status: string;
}

interface LogisticsEventRow {
  case_id: string;
  start_local: string;
  end_local: string;
  event: string;
  stream: string | null;
  incremental_transfer_t: number | null;
  locator_report_index_field: string;
  start_utc: string;
  end_utc: string;
}

const EVENT_LANE_Y = [0.82, 0.5, 0.2] as const;

export const MetoceanPage: React.FC = () => {
  const { draftParams, lastRun, isStale } = useScenario();
  const [activeCase, setActiveCase] = useState<'F15' | 'F1C'>('F15');
  const [tzMode, setTzMode] = useState<'utc' | 'local'>('utc');
  const [envelope, setEnvelope] = useState<'12_3' | '15_4'>('12_3');
  const [zoomRange, setZoomRange] = useState<{ start: number; end: number }>({ start: 0, end: 100 });
  const [selectedEvent, setSelectedEvent] = useState<LogisticsEventRow | null>(null);
  const [chartInstance, setChartInstance] = useState<echarts.ECharts | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metRows, setMetRows] = useState<MetoceanRow[]>([]);
  const [events, setEvents] = useState<LogisticsEventRow[]>([]);
  const [wells, setWells] = useState<WellLocationRow[]>([]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    Promise.all([
      api.getEvidence<MetoceanRow>('metocean_integrated'),
      api.getEvidence<LogisticsEventRow>('logistics_events'),
      api.getEvidence<WellLocationRow>('well_locations'),
    ])
      .then(([mRes, eRes, wRes]) => {
        if (!active) return;
        setMetRows(mRes.rows);
        setEvents(eRes.rows);
        setWells(wRes.rows);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load metocean datasets.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const caseMet = useMemo(
    () => metRows.filter((r) => r.case_id === activeCase),
    [metRows, activeCase]
  );

  const caseEvents = useMemo(
    () => events.filter((e) => e.case_id === activeCase),
    [events, activeCase]
  );

  const stats = useMemo(() => {
    const maxWind = caseMet.length > 0 ? Math.max(...caseMet.map((r) => Number(r.wind10_ms))) : 0;
    const maxHs = caseMet.length > 0 ? Math.max(...caseMet.map((r) => Number(r.hs_m))) : 0;
    const totalWowH = caseMet.reduce((acc, r) => acc + Number(r.wow_minutes || 0), 0) / 60;
    const partialHours = caseMet.filter((r) => Number(r.logged_minutes) < 60).length;
    return { count: caseMet.length, maxWind, maxHs, totalWowH, partialHours };
  }, [caseMet]);

  const windLimit = envelope === '12_3' ? 12 : 15;
  const waveLimit = envelope === '12_3' ? 3 : 4;

  const chartOption = useMemo<echarts.EChartsCoreOption>(() => {
    if (caseMet.length === 0) return {};
    const timeLabels = caseMet.map((r) =>
      tzMode === 'utc' ? r.time_utc.slice(0, 16) : r.time_local.slice(0, 16)
    );
    const windVals = caseMet.map((r) => Number(r.wind10_ms));
    const hsVals = caseMet.map((r) => Number(r.hs_m));
    const wowVals = caseMet.map((r) => Number(r.wow_minutes));
    const partialPoints = caseMet
      .map((r, i) => (Number(r.logged_minutes) < 60 ? [i, Number(r.wow_minutes), Number(r.logged_minutes)] : null))
      .filter((x): x is [number, number, number] => x !== null);

    // Assign non-overlapping vertical event lanes based on horizontal proximity on the hourly axis.
    const lastIdxPerLane = [-999, -999, -999];
    const eventPoints = caseEvents.map((ev, idx) => {
      const targetStr = tzMode === 'utc' ? ev.start_utc.slice(0, 13) : ev.start_local.slice(0, 13).replace('T', ' ');
      let matchIdx = timeLabels.findIndex((lbl) => lbl.startsWith(targetStr));
      if (matchIdx < 0) {
        const evMs = Date.parse(ev.start_utc);
        let bestDiff = Infinity;
        caseMet.forEach((r, i) => {
          const diff = Math.abs(r.timestamp_ms - evMs);
          if (diff < bestDiff) {
            bestDiff = diff;
            matchIdx = i;
          }
        });
      }
      const xIdx = Math.max(0, matchIdx);
      let lane = lastIdxPerLane.findIndex((prev) => xIdx - prev >= 14);
      if (lane < 0) lane = idx % EVENT_LANE_Y.length;
      lastIdxPerLane[lane] = xIdx;

      return {
        value: [xIdx, EVENT_LANE_Y[lane]],
        eventObj: ev,
        shortTitle: ev.event.length > 24 ? `${ev.event.slice(0, 22)}…` : ev.event,
      };
    });

    return {
      animation: false,
      textStyle: BASE_TEXT_STYLE,
      axisPointer: {
        link: [{ xAxisIndex: 'all' }],
        lineStyle: { color: CHART_COLORS.inkSecondary, width: 1, type: 'dashed' },
      },
      tooltip: {
        ...BASE_TOOLTIP,
        trigger: 'axis',
        axisPointer: { type: 'line' },
        formatter: (items: Array<{ axisValue?: string; seriesName?: string; data?: unknown }>) => {
          const first = items[0];
          if (!first) return '';
          const header = `<strong>${first.axisValue} (${tzMode.toUpperCase()})</strong>`;
          const lines = items
            .map((it) => {
              if (it.seriesName === 'Vessel / logistics events') {
                const d = it.data as { eventObj?: LogisticsEventRow };
                if (d?.eventObj) {
                  return `<span style="color:#086E80">Event: ${d.eventObj.event}</span>`;
                }
                return '';
              }
              if (it.seriesName === 'Partial DDR hour') {
                const arr = it.data as [number, number, number];
                return `Partial DDR coverage: ${arr[2]} logged min`;
              }
              return `${it.seriesName}: <strong>${Number(it.data).toFixed(2)}</strong>`;
            })
            .filter(Boolean);
          return `${header}<br/>${lines.join('<br/>')}`;
        },
      },
      dataZoom: [
        {
          type: 'slider',
          xAxisIndex: [0, 1, 2, 3],
          start: zoomRange.start,
          end: zoomRange.end,
          bottom: 6,
          height: 22,
        },
        {
          type: 'inside',
          xAxisIndex: [0, 1, 2, 3],
          start: zoomRange.start,
          end: zoomRange.end,
        },
      ],
      grid: [
        { left: 64, right: 24, top: 16, height: 64 },
        { left: 64, right: 24, top: 96, height: 108 },
        { left: 64, right: 24, top: 224, height: 108 },
        { left: 64, right: 24, top: 352, height: 88 },
      ],
      xAxis: [
        { type: 'category', gridIndex: 0, data: timeLabels, axisLabel: { show: false }, axisTick: { show: false }, axisLine: { show: false } },
        { type: 'category', gridIndex: 1, data: timeLabels, axisLabel: { show: false }, axisTick: { show: false } },
        { type: 'category', gridIndex: 2, data: timeLabels, axisLabel: { show: false }, axisTick: { show: false } },
        {
          ...BASE_AXIS,
          type: 'category',
          gridIndex: 3,
          data: timeLabels,
          axisLabel: {
            color: CHART_COLORS.inkSecondary,
            fontSize: 12,
            formatter: (v: string) => v.slice(5),
          },
        },
      ],
      yAxis: [
        {
          gridIndex: 0,
          type: 'value',
          min: 0,
          max: 1,
          axisLabel: { show: false },
          splitLine: { show: false },
          name: 'Events',
          nameLocation: 'middle',
          nameGap: 36,
          nameTextStyle: { color: CHART_COLORS.inkMuted, fontSize: 12 },
        },
        {
          ...BASE_AXIS,
          gridIndex: 1,
          type: 'value',
          name: 'Wind (m/s)',
          nameLocation: 'middle',
          nameGap: 42,
        },
        {
          ...BASE_AXIS,
          gridIndex: 2,
          type: 'value',
          name: 'Hs (m)',
          nameLocation: 'middle',
          nameGap: 42,
        },
        {
          ...BASE_AXIS,
          gridIndex: 3,
          type: 'value',
          min: 0,
          max: 60,
          name: 'WOW (min/h)',
          nameLocation: 'middle',
          nameGap: 42,
        },
      ],
      series: [
        {
          name: 'Vessel / logistics events',
          type: 'scatter',
          xAxisIndex: 0,
          yAxisIndex: 0,
          symbol: 'pin',
          symbolSize: 16,
          itemStyle: { color: CHART_COLORS.brand },
          label: {
            show: true,
            position: 'right',
            formatter: (p: { data?: { shortTitle?: string } }) => p.data?.shortTitle ?? '',
            fontSize: 12,
            color: CHART_COLORS.ink,
          },
          labelLayout: { hideOverlap: true },
          data: eventPoints,
        },
        {
          name: 'ERA5 10 m Wind (m/s)',
          type: 'line',
          xAxisIndex: 1,
          yAxisIndex: 1,
          showSymbol: false,
          lineStyle: { color: CHART_COLORS.physics, width: 2 },
          itemStyle: { color: CHART_COLORS.physics },
          data: windVals,
          markLine: {
            symbol: ['none', 'none'],
            silent: true,
            data: [
              {
                yAxis: windLimit,
                lineStyle: { color: CHART_COLORS.danger, type: 'dashed', width: 1.5 },
                label: {
                  show: true,
                  position: 'insideEndTop',
                  formatter: `Hypothetical wind limit (${windLimit} m/s)`,
                  color: CHART_COLORS.danger,
                  fontSize: 12,
                },
              },
            ],
          },
        },
        {
          name: 'ERA5 Wave Hs (m)',
          type: 'line',
          xAxisIndex: 2,
          yAxisIndex: 2,
          showSymbol: false,
          lineStyle: { color: CHART_COLORS.hybrid, width: 2 },
          itemStyle: { color: CHART_COLORS.hybrid },
          data: hsVals,
          markLine: {
            symbol: ['none', 'none'],
            silent: true,
            data: [
              {
                yAxis: waveLimit,
                lineStyle: { color: CHART_COLORS.danger, type: 'dashed', width: 1.5 },
                label: {
                  show: true,
                  position: 'insideEndTop',
                  formatter: `Hypothetical Hs limit (${waveLimit} m)`,
                  color: CHART_COLORS.danger,
                  fontSize: 12,
                },
              },
            ],
          },
        },
        {
          name: 'DDR WOW (min/h)',
          type: 'bar',
          xAxisIndex: 3,
          yAxisIndex: 3,
          itemStyle: { color: CHART_COLORS.wowBar },
          data: wowVals,
        },
        {
          name: 'Partial DDR hour',
          type: 'scatter',
          xAxisIndex: 3,
          yAxisIndex: 3,
          symbol: 'triangle',
          symbolSize: 8,
          itemStyle: { color: CHART_COLORS.danger },
          data: partialPoints,
        },
      ],
    };
  }, [caseMet, caseEvents, tzMode, windLimit, waveLimit, zoomRange]);

  const applyZoom = (start: number, end: number) => {
    setZoomRange({ start, end });
    if (chartInstance) {
      chartInstance.dispatchAction({ type: 'dataZoom', start, end });
    }
  };

  const handleEventSelect = (ev: LogisticsEventRow) => {
    setSelectedEvent(ev);
    const evMs = Date.parse(ev.start_utc);
    let idx = caseMet.findIndex((r) => Math.abs(r.timestamp_ms - evMs) <= 3600_000);
    if (idx < 0) idx = 0;
    const total = Math.max(1, caseMet.length - 1);
    const startPct = Math.max(0, Math.floor(((idx - 10) / total) * 100));
    const endPct = Math.min(100, Math.ceil(((idx + 12) / total) * 100));
    applyZoom(startPct, Math.max(startPct + 12, endPct));
  };

  const metOodKeys = (lastRun?.result.outside_training_marginal_range ?? []).filter((k) =>
    ['wind', 'wave', 'wind_slope', 'wave_slope', 'eta', 'transfer_rate', 'booked'].includes(k)
  );
  const scenarioEnvKey: '12_3' | '15_4' =
    draftParams && Math.abs(draftParams.wind_limit - 15) < 1e-6 && Math.abs(draftParams.wave_limit - 4) < 1e-6
      ? '15_4'
      : '12_3';

  if (loading) {
    return (
      <div className="space-y-3.5">
        <RouteHeading title="Offshore Metocean" subtitle="Historical ERA5 reanalysis and DDR waiting-on-weather" />
        <EmptyErrorState
          variant="loading"
          title="Loading ERA5 reanalysis and DDR logistics logs"
          description="Reading 274 hourly synchronized records for Volve F15 and F1C."
        />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-3.5">
        <RouteHeading title="Offshore Metocean" subtitle="Historical ERA5 reanalysis and DDR waiting-on-weather" />
        <EmptyErrorState variant="error" title="Failed to load metocean evidence" description={error} />
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      <RouteHeading
        title="Offshore Metocean"
        subtitle="Retrospective ECMWF ERA5 hourly reanalysis synchronized with DDR waiting-on-weather minutes (not a live or issued forecast)"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone="neutral" icon="info">
              ERA5 reanalysis (retrospective)
            </StatusBadge>
            <div
              role="group"
              aria-label="Select well metocean period"
              className="inline-flex rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] p-0.5"
            >
              {(['F15', 'F1C'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={activeCase === c}
                  onClick={() => {
                    setActiveCase(c);
                    setSelectedEvent(null);
                    applyZoom(0, 100);
                  }}
                  className={`min-h-[38px] rounded-[6px] px-3.5 py-1.5 text-[13.5px] font-semibold ${
                    activeCase === c ? 'bg-[var(--brand)] text-white' : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  {c === 'F15' ? 'F15 (168 h)' : 'F1C (106 h)'}
                </button>
              ))}
            </div>
          </div>
        }
      />

      {/* Glass surface 2 of max 2 (R-10): Controls bar */}
      <section className="glass-surface flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-panel)] border px-4 py-2">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-[var(--ink-secondary)]">Axis time:</span>
            {(['utc', 'local'] as const).map((tz) => (
              <button
                key={tz}
                type="button"
                aria-pressed={tzMode === tz}
                onClick={() => setTzMode(tz)}
                className={`min-h-[38px] rounded-[var(--radius-control)] border px-3 py-1 text-xs font-semibold ${
                  tzMode === tz
                    ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                    : 'border-[var(--line-strong)] bg-[var(--surface)] text-[var(--ink-secondary)]'
                }`}
              >
                {tz.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="metocean-envelope" className="text-xs font-semibold text-[var(--ink-secondary)]">
              Hypothetical envelope:
            </label>
            <select
              id="metocean-envelope"
              value={envelope}
              onChange={(e) => setEnvelope(e.target.value as '12_3' | '15_4')}
              className="min-h-[38px] rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] px-3 py-1 text-[13px] font-medium text-[var(--ink)]"
            >
              <option value="12_3">12 m/s wind &amp; 3 m Hs (hypothetical)</option>
              <option value="15_4">15 m/s wind &amp; 4 m Hs (hypothetical)</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            applyZoom(0, 100);
            setSelectedEvent(null);
          }}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset zoom</span>
        </button>
      </section>

      {/* Hairline-divided Computed Summary Strip */}
      <section className="panel-surface overflow-hidden">
        <div className="kpi-band-bg grid grid-cols-2 divide-y divide-[var(--line)] sm:grid-cols-5 sm:divide-x sm:divide-y-0">
          <div className="px-4 py-3">
            <p className="text-xs font-semibold text-[var(--ink-muted)]">ERA5 hourly samples</p>
            <p className="tabular-nums mt-0.5 text-[24px] font-semibold leading-tight text-[var(--ink)]">
              {stats.count} <span className="text-xs font-normal text-[var(--ink-muted)]">(274 total)</span>
            </p>
          </div>
          <div className="px-4 py-3">
            <p className="text-xs font-semibold text-[var(--ink-muted)]">Max 10 m wind (reanalysis)</p>
            <p className="tabular-nums mt-0.5 text-[24px] font-semibold leading-tight text-[var(--physics)]">
              {stats.maxWind.toFixed(2)} m/s
            </p>
          </div>
          <div className="px-4 py-3">
            <p className="text-xs font-semibold text-[var(--ink-muted)]">Max wave Hs (reanalysis)</p>
            <p className="tabular-nums mt-0.5 text-[24px] font-semibold leading-tight text-[var(--hybrid)]">
              {stats.maxHs.toFixed(2)} m
            </p>
          </div>
          <div className="px-4 py-3">
            <p className="text-xs font-semibold text-[var(--ink-muted)]">Logged WOW hours</p>
            <p className="tabular-nums mt-0.5 text-[24px] font-semibold leading-tight text-[var(--pure-ml)]">
              {stats.totalWowH.toFixed(2)} h
            </p>
            {stats.totalWowH === 0 && (
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                0 logged WOW hours; see partial coverage
              </p>
            )}
          </div>
          <div className="px-4 py-3">
            <p className="text-xs font-semibold text-[var(--ink-muted)]">Partial-logged hours</p>
            <p className="tabular-nums mt-0.5 text-[24px] font-semibold leading-tight text-[var(--ink)]">
              {stats.partialHours}
            </p>
          </div>
        </div>
      </section>

      {/* Variant C pattern: Active scenario envelope inspector (metocean & vessel limits) */}
      {draftParams && (
        <section aria-label="Active scenario envelope" className="panel-surface overflow-hidden">
          <div className="panel-head-strip flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
            <div>
              <h2 className="text-[17px] font-semibold text-[var(--ink)]">Active scenario envelope</h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                Live Operations draft{isStale ? ' (stale)' : ''} compared against hypothetical chart limits (retrospective ERA5 below stays independent).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setEnvelope(scenarioEnvKey)}
                className="inline-flex min-h-[34px] items-center rounded-[var(--radius-control)] border border-[var(--brand-line)] bg-[var(--brand-soft)] px-3 py-1 text-xs font-semibold text-[var(--brand)] hover:bg-[#d5eaee]"
              >
                Match chart threshold ({draftParams.wind_limit} m/s, {draftParams.wave_limit} m)
              </button>
              <Link
                to="/"
                className="inline-flex min-h-[34px] items-center rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
              >
                Edit on Operations
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2">
            <dl className="env-dl">
              <div>
                <dt>Scenario 10 m wind vs limit</dt>
                <dd className="tabular-nums">
                  {draftParams.wind.toFixed(2)} / {draftParams.wind_limit.toFixed(0)} m/s (slope{' '}
                  {draftParams.wind_slope >= 0 ? '+' : ''}
                  {draftParams.wind_slope.toFixed(3)} m/s/h)
                </dd>
              </div>
              <div>
                <dt>Scenario wave Hs vs limit</dt>
                <dd className="tabular-nums">
                  {draftParams.wave.toFixed(2)} / {draftParams.wave_limit.toFixed(0)} m (slope{' '}
                  {draftParams.wave_slope >= 0 ? '+' : ''}
                  {draftParams.wave_slope.toFixed(3)} m/h)
                </dd>
              </div>
              <div>
                <dt>Metocean marginal support</dt>
                <dd className={metOodKeys.length > 0 ? 'font-mono-id text-[var(--warning)]' : 'text-[var(--success)]'}>
                  {metOodKeys.length > 0 ? metOodKeys.join(', ') : 'Inside F15 bounds'}
                </dd>
              </div>
            </dl>
            <dl className="env-dl">
              <div>
                <dt>Planned vessel ETA</dt>
                <dd className="tabular-nums">{draftParams.eta.toFixed(2)} h (+1.5 h setup)</dd>
              </div>
              <div>
                <dt>Transfer capacity &amp; booked volume</dt>
                <dd className="tabular-nums">
                  {draftParams.transfer_rate.toFixed(1)} m3/h · {draftParams.booked.toFixed(1)} m3 booked
                </dd>
              </div>
              <div>
                <dt>Chart threshold overlay</dt>
                <dd className="tabular-nums">
                  {windLimit} m/s wind · {waveLimit} m Hs (hypothetical)
                </dd>
              </div>
            </dl>
          </div>
        </section>
      )}

      {/* Synchronized 3-panel chart + 3-lane event annotation strip */}
      <ChartFrame
        title={`Synchronized ERA5 wind, wave Hs, and DDR WOW (${activeCase}, ${tzMode.toUpperCase()})`}
        caption="Linked crosshair and brush zoom across staggered event lanes, 10 m wind, wave Hs, and waiting-on-weather minutes. Thresholds are hypothetical envelopes, not live limits."
        sourceFootnote="Sources: evidence/phase3/metocean_integrated.csv (274 hourly ERA5 reanalysis samples) and logistics_events.csv. Retrospective only; not an issued operational forecast or DP clearance."
        option={chartOption}
        height={530}
        onChartReady={setChartInstance}
        onChartClick={(raw) => {
          const p = raw as { data?: { eventObj?: LogisticsEventRow } };
          if (p?.data?.eventObj) {
            handleEventSelect(p.data.eventObj);
          }
        }}
        legendContent={
          <>
            <span className="inline-flex items-center gap-2 text-xs text-[var(--ink)]">
              <span className="inline-block h-0.5 w-4 bg-[var(--physics)]" aria-hidden="true" />
              ERA5 Wind 10 m (m/s)
            </span>
            <span className="inline-flex items-center gap-2 text-xs text-[var(--ink)]">
              <span className="inline-block h-0.5 w-4 bg-[var(--hybrid)]" aria-hidden="true" />
              ERA5 Wave Hs (m)
            </span>
            <span className="inline-flex items-center gap-2 text-xs text-[var(--ink)]">
              <span className="inline-block h-3 w-3 bg-[var(--pure-ml)]" aria-hidden="true" />
              Logged WOW (min/h)
            </span>
            <span className="inline-flex items-center gap-2 text-xs text-[var(--danger)]">
              <span className="inline-block h-0 w-0 border-x-[5px] border-b-[8px] border-x-transparent border-b-[var(--danger)]" aria-hidden="true" />
              Partial DDR hour (&lt;60 min logged)
            </span>
            <span className="inline-flex items-center gap-2 text-xs text-[var(--danger)]">
              <span className="inline-block h-0.5 w-4 border-b-2 border-dashed border-[var(--danger)]" aria-hidden="true" />
              Hypothetical threshold ({windLimit} m/s, {waveLimit} m)
            </span>
          </>
        }
        fallbackTable={
          <table className="w-full border-collapse text-left text-[13px]">
            <thead className="bg-[var(--surface-head)]">
              <tr>
                <th className="px-3 py-2 font-semibold">Timestamp ({tzMode.toUpperCase()})</th>
                <th className="px-3 py-2 text-right font-semibold">Wind (m/s)</th>
                <th className="px-3 py-2 text-right font-semibold">Hs (m)</th>
                <th className="px-3 py-2 text-right font-semibold">WOW (min)</th>
                <th className="px-3 py-2 text-right font-semibold">Logged (min)</th>
              </tr>
            </thead>
            <tbody>
              {caseMet.map((r) => (
                <tr key={r.time_utc} className="border-t border-[var(--line)]">
                  <td className="tabular-nums px-3 py-1.5">{tzMode === 'utc' ? r.time_utc : r.time_local}</td>
                  <td className="tabular-nums px-3 py-1.5 text-right">{Number(r.wind10_ms).toFixed(2)}</td>
                  <td className="tabular-nums px-3 py-1.5 text-right">{Number(r.hs_m).toFixed(2)}</td>
                  <td className="tabular-nums px-3 py-1.5 text-right">{Number(r.wow_minutes).toFixed(0)}</td>
                  <td className="tabular-nums px-3 py-1.5 text-right">{Number(r.logged_minutes).toFixed(0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        }
      />

      {selectedEvent && (
        <div className="panel-surface flex flex-wrap items-center justify-between gap-2 border-l-4 border-l-[var(--brand)] px-4 py-3 text-[13px]">
          <div>
            <p className="font-semibold text-[var(--ink)]">Focused event window: {selectedEvent.event}</p>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              {tzMode === 'utc' ? `${selectedEvent.start_utc} to ${selectedEvent.end_utc}` : `${selectedEvent.start_local} to ${selectedEvent.end_local}`}{' '}
              · Stream: {selectedEvent.stream ?? 'Unspecified'} · Locator:{' '}
              <span className="font-mono-id">{selectedEvent.locator_report_index_field}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              applyZoom(0, 100);
              setSelectedEvent(null);
            }}
            className="min-h-[36px] rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--ink)]"
          >
            Show full window
          </button>
        </div>
      )}

      {/* Historical Logistics Events Table */}
      <section className="panel-surface p-4 sm:p-5">
        <h2 className="text-[17px] sm:text-[18px] font-semibold text-[var(--ink)]">
          Historical DDR vessel &amp; waste logistics events ({activeCase})
        </h2>
        <p className="mt-0.5 text-[14px] text-[var(--ink-secondary)]">
          Use &quot;Zoom to event&quot; to inspect the synchronized metocean window around any logged event. Note: F15 slurry transfer is distinct from skip delivery; F1C 50 t (40 t + 10 t) is transferred mass, not tank capacity.
        </p>
        <div className="mt-3 overflow-x-auto rounded-[var(--radius-control)] border border-[var(--line)]">
          <table className="w-full min-w-[700px] border-collapse text-left text-[13px]">
            <thead className="bg-[var(--surface-head)] text-[var(--ink-secondary)]">
              <tr>
                <th className="px-3 py-2.5 font-semibold">Start ({tzMode.toUpperCase()})</th>
                <th className="px-3 py-2.5 font-semibold">End ({tzMode.toUpperCase()})</th>
                <th className="px-3 py-2.5 font-semibold">Stream</th>
                <th className="px-3 py-2.5 font-semibold">Logged event</th>
                <th className="px-3 py-2.5 text-right font-semibold">Mass (t)</th>
                <th className="px-3 py-2.5 font-semibold">DDR locator</th>
                <th className="px-3 py-2.5 text-right font-semibold">Timeline</th>
              </tr>
            </thead>
            <tbody>
              {caseEvents.map((ev, idx) => (
                <tr
                  key={`${ev.case_id}-${idx}`}
                  className={`border-t border-[var(--line)] ${
                    selectedEvent === ev ? 'bg-[var(--brand-soft)]/50' : 'hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  <td className="tabular-nums px-3 py-2.5">
                    {tzMode === 'utc' ? ev.start_utc : ev.start_local}
                  </td>
                  <td className="tabular-nums px-3 py-2.5">
                    {tzMode === 'utc' ? ev.end_utc : ev.end_local}
                  </td>
                  <td className="px-3 py-2.5 font-medium">{ev.stream ?? 'Not specified'}</td>
                  <td className="px-3 py-2.5 font-medium text-[var(--ink)]">{ev.event}</td>
                  <td className="tabular-nums px-3 py-2.5 text-right">
                    {ev.incremental_transfer_t !== null ? `${ev.incremental_transfer_t} t` : 'Unknown'}
                  </td>
                  <td className="font-mono-id px-3 py-2.5 text-[var(--ink-secondary)]">
                    {ev.locator_report_index_field}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleEventSelect(ev)}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand)]"
                    >
                      <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Zoom to event</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <WellMap wells={wells} activeCase={activeCase} />
    </div>
  );
};
