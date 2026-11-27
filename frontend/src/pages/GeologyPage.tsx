import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type * as echarts from 'echarts';
import { AlertTriangle, CheckCircle2, Copy, RotateCcw } from 'lucide-react';
import { useScenario } from '../context/ScenarioContext';
import { api } from '../lib/api';
import { BASE_AXIS, BASE_TEXT_STYLE, BASE_TOOLTIP, CHART_COLORS } from '../lib/chartTheme';
import { formatNumber } from '../lib/format';
import { ChartFrame } from '../components/ui/ChartFrame';
import { Disclosure } from '../components/ui/Disclosure';
import { EmptyErrorState } from '../components/ui/EmptyErrorState';
import { RouteHeading } from '../components/ui/RouteHeading';
import { StatusBadge } from '../components/ui/StatusBadge';

interface DrillingIntervalRow {
  case_id: string;
  source_id: string;
  report_index: number;
  field_index: number;
  start_utc: string;
  end_utc: string;
  duration_h: number;
  md_start: number;
  md_end: number;
  progress_m: number;
  diam_in: number;
  nominal_m3: number;
  interval_rop_m_h: number;
  operator_rop_min: number | null;
  operator_rop_max: number | null;
  formation_group: string;
  flag: string | null;
}

interface LithologySegmentRow {
  source_id: string;
  md_start: number;
  md_end: number;
  progress_m: number;
  nominal_m3: number;
  lithology: string | null;
  status: 'uncovered' | 'reported' | 'overlap_conflict';
  lith_sources: string | null;
}

interface FormationTopRow {
  well: string;
  marker: string;
  md_m: number;
  tvd_m: number;
  qualifier: string | null;
  source_line: number;
}

interface FluidRow {
  case_id: string;
  docName: string;
  dTim: string;
  density: number | null;
  locationSample: string | null;
  md: number | null;
  mudClass: string | null;
  type: string | null;
  pv: number | null;
  yp: number | null;
}

const INTERVAL_PAGE_SIZE = 7;

function shortLithologyLabel(lith: string | null, status: string, spanM: number): string {
  if (status === 'overlap_conflict') return 'Conflict 1560–1660 m';
  if (status === 'uncovered') return spanM >= 25 ? 'Uncovered' : '';
  if (!lith || spanM < 45) return '';
  const cleaned = lith.replace(/\s+/g, ' ').trim();
  return cleaned.length > 26 ? `${cleaned.slice(0, 24)}…` : cleaned;
}

export const GeologyPage: React.FC = () => {
  const { draftParams, lastRun, isStale, geologyContext, setGeologyContext, applyEstimatedRate } = useScenario();
  const [activeCase, setActiveCase] = useState<'F15' | 'F1C'>('F15');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [intervals, setIntervals] = useState<DrillingIntervalRow[]>([]);
  const [lithSegments, setLithSegments] = useState<LithologySegmentRow[]>([]);
  const [formationTops, setFormationTops] = useState<FormationTopRow[]>([]);
  const [fluidRows, setFluidRows] = useState<FluidRow[]>([]);

  const [selectedSourceId, setSelectedSourceId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [intervalFilter, setIntervalFilter] = useState('');
  const [intervalPage, setIntervalPage] = useState(1);
  const [showAllIntervals, setShowAllIntervals] = useState(false);

  // Geometric rate calculator state (kept separate from scenario draft until explicit Apply)
  const [calcDiam, setCalcDiam] = useState<number>(draftParams?.diam ?? 12.25);
  const [calcRop, setCalcRop] = useState<number>(draftParams?.rop ?? 18.43);
  const [calcLoad, setCalcLoad] = useState<number>(draftParams?.load ?? 0.59);
  const [calcWash, setCalcWash] = useState<number>(draftParams?.wash ?? 1.15);
  const [calcBulk, setCalcBulk] = useState<number>(draftParams?.bulk ?? 1.3);
  const [calcRoute, setCalcRoute] = useState<number>(draftParams?.route ?? 0.75);
  const [applyFeedback, setApplyFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    Promise.all([
      api.getEvidence<DrillingIntervalRow>('drilling_intervals'),
      api.getEvidence<LithologySegmentRow>('lithology_segments'),
      api.getEvidence<FormationTopRow>('formation_tops'),
      api.getEvidence<FluidRow>('fluid_clean'),
    ])
      .then(([intRes, lithRes, topRes, flRes]) => {
        if (!active) return;
        setIntervals(intRes.rows);
        setLithSegments(lithRes.rows);
        setFormationTops(topRes.rows);
        setFluidRows(flRes.rows);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load geology evidence.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const caseIntervals = useMemo(
    () => intervals.filter((r) => r.case_id === activeCase),
    [intervals, activeCase]
  );

  const filteredIntervals = useMemo(() => {
    const q = intervalFilter.trim().toLowerCase();
    if (!q) return caseIntervals;
    return caseIntervals.filter(
      (r) =>
        r.source_id.toLowerCase().includes(q) ||
        `r${r.report_index}:a${r.field_index}`.includes(q) ||
        `${r.md_start}-${r.md_end}`.includes(q) ||
        String(r.md_start).includes(q) ||
        String(r.md_end).includes(q)
    );
  }, [caseIntervals, intervalFilter]);

  const intervalTotalPages = Math.max(1, Math.ceil(filteredIntervals.length / INTERVAL_PAGE_SIZE));
  const visibleIntervals = showAllIntervals
    ? filteredIntervals
    : filteredIntervals.slice((intervalPage - 1) * INTERVAL_PAGE_SIZE, intervalPage * INTERVAL_PAGE_SIZE);

  const caseTops = useMemo(
    () => formationTops.filter((r) => r.well === activeCase),
    [formationTops, activeCase]
  );

  const caseSummary = useMemo(() => {
    const totalVol = caseIntervals.reduce((acc, r) => acc + Number(r.nominal_m3 || 0), 0);
    const totalProg = caseIntervals.reduce((acc, r) => acc + Number(r.progress_m || 0), 0);
    const minMd = caseIntervals.length > 0 ? Math.min(...caseIntervals.map((r) => r.md_start)) : 0;
    const maxMd = caseIntervals.length > 0 ? Math.max(...caseIntervals.map((r) => r.md_end)) : 0;
    const diam = caseIntervals[0]?.diam_in ?? (activeCase === 'F15' ? 12.25 : 17.5);
    return {
      diam,
      count: caseIntervals.length,
      totalVol,
      totalProg,
      minMd,
      maxMd,
    };
  }, [caseIntervals, activeCase]);

  const allTotalNominalVol = useMemo(
    () => intervals.reduce((acc, r) => acc + Number(r.nominal_m3 || 0), 0),
    [intervals]
  );

  const nominalRockRateM3h = useMemo(() => {
    if (calcDiam <= 0 || calcRop <= 0) return 0;
    const areaM2 = (Math.PI * Math.pow(calcDiam * 0.0254, 2)) / 4;
    return areaM2 * calcRop;
  }, [calcDiam, calcRop]);

  const estimatedInflowM3h = useMemo(
    () => nominalRockRateM3h * calcLoad * calcWash * calcBulk * calcRoute,
    [nominalRockRateM3h, calcLoad, calcWash, calcBulk, calcRoute]
  );

  const wellLogOption = useMemo<echarts.EChartsCoreOption>(() => {
    if (caseIntervals.length === 0) return {};
    const minMd = Math.min(...caseIntervals.map((r) => r.md_start));
    const maxMd = Math.max(...caseIntervals.map((r) => r.md_end));

    const ropBlocks = caseIntervals.map((r) => [
      r.md_start,
      r.md_end,
      r.interval_rop_m_h,
      r.source_id,
      r.source_id === selectedSourceId ? 1 : 0,
    ]);

    const volBlocks = caseIntervals.map((r) => [
      r.md_start,
      r.md_end,
      r.nominal_m3,
      r.source_id,
      r.source_id === selectedSourceId ? 1 : 0,
    ]);

    const lithBlocks =
      activeCase === 'F1C'
        ? lithSegments.map((s) => [
            s.md_start,
            s.md_end,
            s.status === 'overlap_conflict' ? 2 : s.status === 'uncovered' ? 0 : 1,
            s.source_id,
            s.lithology ?? 'Uncovered in DDR lithShowInfo',
            s.status,
            shortLithologyLabel(s.lithology, s.status, s.md_end - s.md_start),
          ])
        : caseIntervals.map((r) => [
            r.md_start,
            r.md_end,
            1,
            r.source_id,
            'Hordaland Group (Phase 2 marker correlation; direct lithology unrecorded)',
            'correlated',
            '',
          ]);

    const makeDepthBlockSeries = (
      name: string,
      gridIdx: number,
      data: Array<Array<string | number>>,
      fillFn: (statusOrSelected: string | number) => string,
      strokeFn: (statusOrSelected: string | number) => string
    ) => ({
      name,
      type: 'custom',
      xAxisIndex: gridIdx,
      yAxisIndex: gridIdx,
      encode: { x: 2, y: [0, 1] },
      renderItem: (
        _params: unknown,
        api: {
          value: (idx: number) => number;
          coord: (val: [number, number]) => [number, number];
        }
      ) => {
        const mdStart = api.value(0);
        const mdEnd = api.value(1);
        const xVal = api.value(2);
        const flagVal = api.value(4);
        const topLeft = api.coord([0, mdStart]);
        const bottomRight = api.coord([xVal, mdEnd]);
        return {
          type: 'rect',
          shape: {
            x: topLeft[0],
            y: topLeft[1],
            width: Math.max(4, bottomRight[0] - topLeft[0]),
            height: Math.max(3, bottomRight[1] - topLeft[1]),
          },
          style: {
            fill: fillFn(flagVal),
            stroke: strokeFn(flagVal),
            lineWidth: flagVal === 1 ? 2 : 1,
          },
        };
      },
      data,
    });

    const lithSeries = {
      name: 'Lithology / coverage',
      type: 'custom',
      xAxisIndex: 2,
      yAxisIndex: 2,
      encode: { y: [0, 1] },
      renderItem: (
        _params: unknown,
        api: {
          value: (idx: number) => number | string;
          coord: (val: [number, number]) => [number, number];
        }
      ) => {
        const mdStart = Number(api.value(0));
        const mdEnd = Number(api.value(1));
        const statusCode = Number(api.value(2));
        const label = String(api.value(6) ?? '');
        const topLeft = api.coord([0, mdStart]);
        const bottomRight = api.coord([1, mdEnd]);
        const width = Math.max(10, bottomRight[0] - topLeft[0]);
        const height = Math.max(3, bottomRight[1] - topLeft[1]);
        const fill =
          statusCode === 2
            ? '#FCE8E8'
            : statusCode === 0
              ? '#E2E8F0'
              : activeCase === 'F1C'
                ? '#E3F1F3'
                : '#EDF2F7';
        const stroke =
          statusCode === 2 ? CHART_COLORS.danger : statusCode === 0 ? CHART_COLORS.inkMuted : CHART_COLORS.physics;

        const rectNode = {
          type: 'rect',
          shape: { x: topLeft[0], y: topLeft[1], width, height },
          style: {
            fill,
            stroke,
            lineWidth: statusCode === 2 ? 1.5 : 1,
            ...(statusCode === 2
              ? {
                  decal: {
                    symbol: 'rect',
                    dashArrayX: [1, 0],
                    dashArrayY: [3, 3],
                    rotation: -Math.PI / 4,
                    color: 'rgba(161, 42, 53, 0.35)',
                  },
                }
              : statusCode === 0
                ? {
                    decal: {
                      symbol: 'rect',
                      dashArrayX: [1, 0],
                      dashArrayY: [4, 4],
                      rotation: Math.PI / 4,
                      color: 'rgba(82, 103, 123, 0.3)',
                    },
                  }
                : {}),
          },
        };

        if (label && height >= 18) {
          return {
            type: 'group',
            children: [
              rectNode,
              {
                type: 'text',
                style: {
                  x: topLeft[0] + width / 2,
                  y: topLeft[1] + height / 2,
                  text: label,
                  textAlign: 'center',
                  textVerticalAlign: 'middle',
                  fill: statusCode === 2 ? CHART_COLORS.danger : CHART_COLORS.ink,
                  font: `${statusCode === 2 ? 600 : 500} 12px "Inter Variable", system-ui, sans-serif`,
                },
              },
            ],
          };
        }
        return rectNode;
      },
      data: lithBlocks,
    };

    const yAxisShared = {
      ...BASE_AXIS,
      type: 'value',
      inverse: true,
      min: minMd,
      max: maxMd,
      axisLabel: { color: CHART_COLORS.inkSecondary, fontSize: 12, formatter: '{value} m' },
    };

    return {
      animation: false,
      textStyle: BASE_TEXT_STYLE,
      tooltip: {
        ...BASE_TOOLTIP,
        trigger: 'item',
        formatter: (params: { seriesName?: string; data?: Array<string | number> }) => {
          const d = params.data;
          if (!d) return '';
          if (params.seriesName === 'Interval ROP') {
            return `<strong>${d[3]}</strong><br/>MD: ${d[0]} to ${d[1]} m<br/>Interval ROP: <b>${Number(d[2]).toFixed(2)} m/h</b>`;
          }
          if (params.seriesName === 'Nominal rock volume') {
            return `<strong>${d[3]}</strong><br/>MD: ${d[0]} to ${d[1]} m<br/>Nominal rock volume: <b>${Number(d[2]).toFixed(2)} m3</b>`;
          }
          return `<strong>${d[3]}</strong><br/>MD: ${d[0]} to ${d[1]} m<br/>Status: <b>${d[5]}</b><br/>${d[4]}`;
        },
      },
      grid: [
        { left: 86, width: '25%', top: 28, bottom: 42 },
        { left: '42%', width: '24%', top: 28, bottom: 42 },
        { left: '72%', right: 20, top: 28, bottom: 42 },
      ],
      xAxis: [
        { ...BASE_AXIS, gridIndex: 0, type: 'value', min: 0, max: 36, interval: 12, name: 'Interval ROP (m/h)', nameLocation: 'middle', nameGap: 26 },
        { ...BASE_AXIS, gridIndex: 1, type: 'value', min: 0, max: 28, interval: 7, name: 'Nominal rock (m3)', nameLocation: 'middle', nameGap: 26 },
        {
          ...BASE_AXIS,
          gridIndex: 2,
          type: 'value',
          min: 0,
          max: 1,
          axisLabel: { show: false },
          axisTick: { show: false },
          splitLine: { show: false },
          name: activeCase === 'F1C' ? 'Lithology & conflict' : 'Phase 2 correlation (no direct lith.)',
          nameLocation: 'middle',
          nameGap: 26,
        },
      ],
      yAxis: [
        { ...yAxisShared, gridIndex: 0, name: 'MD (m)', nameLocation: 'middle', nameGap: 62 },
        { ...yAxisShared, gridIndex: 1, axisLabel: { show: false } },
        { ...yAxisShared, gridIndex: 2, axisLabel: { show: false } },
      ],
      series: [
        makeDepthBlockSeries(
          'Interval ROP',
          0,
          ropBlocks,
          (sel) => (sel === 1 ? 'rgba(8, 120, 138, 0.45)' : 'rgba(8, 120, 138, 0.22)'),
          (sel) => (sel === 1 ? CHART_COLORS.ink : CHART_COLORS.physics)
        ),
        makeDepthBlockSeries(
          'Nominal rock volume',
          1,
          volBlocks,
          (sel) => (sel === 1 ? 'rgba(148, 96, 11, 0.45)' : 'rgba(148, 96, 11, 0.22)'),
          (sel) => (sel === 1 ? CHART_COLORS.ink : CHART_COLORS.hybrid)
        ),
        lithSeries,
      ],
    };
  }, [caseIntervals, lithSegments, activeCase, selectedSourceId]);

  const handleSelectInterval = (sid: string) => {
    setSelectedSourceId(sid);
    const idx = filteredIntervals.findIndex((r) => r.source_id === sid);
    if (idx >= 0) {
      setIntervalPage(Math.floor(idx / INTERVAL_PAGE_SIZE) + 1);
    }
  };

  const handleLoadIntervalToCalc = (row: DrillingIntervalRow) => {
    setSelectedSourceId(row.source_id);
    setCalcDiam(row.diam_in);
    setCalcRop(row.interval_rop_m_h);
    setGeologyContext({
      source: 'historical_interval',
      caseId: row.case_id,
      intervalSourceId: row.source_id,
      depthSpanLabel: `${row.md_start}–${row.md_end} m MD`,
    });
    setApplyFeedback(null);
  };

  const handleResetCalcToScenario = () => {
    if (!draftParams) return;
    setCalcDiam(draftParams.diam);
    setCalcRop(draftParams.rop);
    setCalcLoad(draftParams.load);
    setCalcWash(draftParams.wash);
    setCalcBulk(draftParams.bulk);
    setCalcRoute(draftParams.route);
    setGeologyContext({ source: 'scenario_defaults' });
    setApplyFeedback(null);
  };

  const handleApplyRate = () => {
    if (estimatedInflowM3h <= 0 || !Number.isFinite(estimatedInflowM3h)) return;
    const sourceLabel =
      geologyContext.source === 'historical_interval'
        ? `${geologyContext.caseId} ${geologyContext.depthSpanLabel}`
        : 'Scenario geology defaults';
    applyEstimatedRate(estimatedInflowM3h, {
      diam: calcDiam,
      rop: calcRop,
      sourceLabel,
    });
    setApplyFeedback(
      `Applied ${estimatedInflowM3h.toFixed(2)} m3/h to scenario draft rate (diam ${calcDiam.toFixed(2)} in, ROP ${calcRop.toFixed(2)} m/h). Run forecast on Operations to update engine results.`
    );
  };

  const copyLocator = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(text);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard may be restricted in headless contexts.
    }
  };

  const diamMismatch = Math.abs(calcDiam - caseSummary.diam) > 0.05;
  const startRow = filteredIntervals.length === 0 ? 0 : showAllIntervals ? 1 : (intervalPage - 1) * INTERVAL_PAGE_SIZE + 1;
  const endRow = showAllIntervals
    ? filteredIntervals.length
    : Math.min(filteredIntervals.length, intervalPage * INTERVAL_PAGE_SIZE);

  const geoOodKeys = (lastRun?.result.outside_training_marginal_range ?? []).filter((k) =>
    ['diam', 'rop', 'age', 'load', 'wash', 'bulk', 'route', 'rate', 'rate_prev'].includes(k)
  );

  if (loading) {
    return (
      <div className="space-y-3.5">
        <RouteHeading title="Geology" subtitle="Historical drilling intervals and geometric cuttings rate" />
        <EmptyErrorState
          variant="loading"
          title="Loading geological intervals and lithology evidence"
          description="Reading Volve F15 and F1C DDR drilling intervals, formation tops, and fluid records."
        />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-3.5">
        <RouteHeading title="Geology" subtitle="Historical drilling intervals and geometric cuttings rate" />
        <EmptyErrorState variant="error" title="Failed to load geology datasets" description={error} />
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      <RouteHeading
        title="Geology"
        subtitle="Historical Volve well-log intervals (Measured Depth MD) and explicit geometric rate calculator"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone="neutral" icon="info">
              Historical record (never auto-edits scenario)
            </StatusBadge>
            <div
              role="group"
              aria-label="Select historical well case"
              className="inline-flex rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] p-0.5"
            >
              {(['F15', 'F1C'] as const).map((well) => (
                <button
                  key={well}
                  type="button"
                  aria-pressed={activeCase === well}
                  onClick={() => {
                    setActiveCase(well);
                    setSelectedSourceId(null);
                    setIntervalFilter('');
                    setIntervalPage(1);
                  }}
                  className={`min-h-[38px] rounded-[6px] px-4 py-1.5 text-[13.5px] font-semibold ${
                    activeCase === well
                      ? 'bg-[var(--brand)] text-white'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  {well === 'F15' ? 'Volve 15/9-F-15' : 'Volve 15/9-F-1 C'}
                </button>
              ))}
            </div>
          </div>
        }
      />

      {/* Hairline-divided Case Summary Metrics */}
      <section className="panel-surface overflow-hidden">
        <div className="kpi-band-bg grid grid-cols-2 divide-y divide-[var(--line)] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="px-4 py-3">
            <p className="text-xs font-semibold text-[var(--ink-muted)]">Hole diameter ({activeCase})</p>
            <p className="tabular-nums mt-0.5 text-[24px] font-semibold leading-tight text-[var(--ink)]">
              {caseSummary.diam} in
            </p>
          </div>
          <div className="px-4 py-3">
            <p className="text-xs font-semibold text-[var(--ink-muted)]">Drilling intervals</p>
            <p className="tabular-nums mt-0.5 text-[24px] font-semibold leading-tight text-[var(--ink)]">
              {caseSummary.count}{' '}
              <span className="text-xs font-normal text-[var(--ink-muted)]">(27 total F15+F1C)</span>
            </p>
          </div>
          <div className="px-4 py-3">
            <p className="text-xs font-semibold text-[var(--ink-muted)]">Nominal rock volume</p>
            <p className="tabular-nums mt-0.5 text-[24px] font-semibold leading-tight text-[var(--ink)]">
              {caseSummary.totalVol.toFixed(2)} m3{' '}
              <span className="text-xs font-normal text-[var(--ink-muted)]">
                ({allTotalNominalVol.toFixed(2)} m3 combined)
              </span>
            </p>
          </div>
          <div className="px-4 py-3">
            <p className="text-xs font-semibold text-[var(--ink-muted)]">Measured depth span</p>
            <p className="tabular-nums mt-0.5 text-[24px] font-semibold leading-tight text-[var(--ink)]">
              {caseSummary.minMd} to {caseSummary.maxMd} m MD
            </p>
          </div>
        </div>
      </section>

      {activeCase === 'F1C' && (
        <div
          role="note"
          className="rounded-[var(--radius-control)] border border-[var(--danger-line)] bg-[var(--danger-soft)] px-4 py-2.5 text-[13px] text-[var(--danger)]"
        >
          <strong>F1C lithology conflict &amp; uncovered interval:</strong> Reports 8 and 10 overlap at{' '}
          <strong>1560 to 1660 m MD</strong> (<em>Claystone with thin limestone stringers</em> vs{' '}
          <em>Shale with some limestone stringers</em>), and <strong>1364 to 1380 m MD</strong> is uncovered in{' '}
          <span className="font-mono-id">lithShowInfo</span>. Ambiguous geology is preserved without artificial interpolation.
        </div>
      )}

      {/* Upper 8/4 split: Well log chart + Active Scenario Envelope & Geometric rate calculator */}
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-8">
          <ChartFrame
            title={`${activeCase === 'F15' ? '15/9-F-15' : '15/9-F-1 C'} Well-log tracks (Measured Depth MD)`}
            caption={
              activeCase === 'F15'
                ? 'Downward Measured Depth (m MD, not TVD). F15 shows Phase 2 formation marker correlation only (direct lithology is not recorded). Click any interval block to highlight below.'
                : 'Downward Measured Depth (m MD, not TVD). Reported F1C lithologies are labelled directly where segment thickness allows. Click any interval block to highlight below.'
            }
            sourceFootnote="Sources: evidence/phase3/drilling_intervals.csv, lithology_segments.csv, formation_tops.csv. Nominal hole volume uses cylinder geometry without washout/bulk adjustments."
            option={wellLogOption}
            height={425}
            onChartClick={(raw) => {
              const p = raw as { data?: Array<string | number> };
              const sid = p?.data?.[3];
              if (typeof sid === 'string') handleSelectInterval(sid);
            }}
            legendContent={
              <>
                <span className="inline-flex items-center gap-2 text-xs text-[var(--ink)]">
                  <span className="inline-block h-3 w-4 border border-[var(--physics)] bg-[rgba(8,120,138,0.22)]" aria-hidden="true" />
                  Interval ROP (m/h)
                </span>
                <span className="inline-flex items-center gap-2 text-xs text-[var(--ink)]">
                  <span className="inline-block h-3 w-4 border border-[var(--hybrid)] bg-[rgba(148,96,11,0.22)]" aria-hidden="true" />
                  Nominal rock per interval (m3)
                </span>
                {activeCase === 'F1C' ? (
                  <>
                    <span className="inline-flex items-center gap-2 text-xs text-[var(--danger)]">
                      <span className="inline-block h-3 w-4 border border-[var(--danger)] bg-[#FCE8E8]" aria-hidden="true" />
                      Overlap conflict (1560–1660 m)
                    </span>
                    <span className="inline-flex items-center gap-2 text-xs text-[var(--ink-muted)]">
                      <span className="inline-block h-3 w-4 border border-[var(--ink-muted)] bg-[#E2E8F0]" aria-hidden="true" />
                      Uncovered (1364–1380 m)
                    </span>
                  </>
                ) : (
                  <span className="inline-flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
                    <span className="inline-block h-3 w-4 border border-[var(--physics)] bg-[#EDF2F7]" aria-hidden="true" />
                    Phase 2 correlation only (no direct lithology)
                  </span>
                )}
              </>
            }
            fallbackTable={
              <table className="w-full border-collapse text-left text-[13px]">
                <thead className="bg-[var(--surface-head)]">
                  <tr>
                    <th className="px-3 py-2 font-semibold">MD range (m)</th>
                    <th className="px-3 py-2 text-right font-semibold">ROP (m/h)</th>
                    <th className="px-3 py-2 text-right font-semibold">Nominal (m3)</th>
                    <th className="px-3 py-2 font-semibold">Formation / flag</th>
                  </tr>
                </thead>
                <tbody>
                  {caseIntervals.map((r) => (
                    <tr key={r.source_id} className="border-t border-[var(--line)]">
                      <td className="tabular-nums px-3 py-2">
                        {r.md_start}–{r.md_end}
                      </td>
                      <td className="tabular-nums px-3 py-2 text-right">{r.interval_rop_m_h.toFixed(2)}</td>
                      <td className="tabular-nums px-3 py-2 text-right">{r.nominal_m3.toFixed(2)}</td>
                      <td className="px-3 py-2">{r.formation_group}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            }
          />
        </div>

        <aside className="space-y-3.5 xl:col-span-4">
          {/* Variant C pattern: Active scenario envelope inspector (geology & inflow terms) */}
          {draftParams && (
            <section aria-label="Active scenario envelope" className="panel-surface overflow-hidden">
              <div className="panel-head-strip flex items-center justify-between gap-2 px-4 py-2.5">
                <div>
                  <h2 className="text-[17px] font-semibold text-[var(--ink)]">Active scenario envelope</h2>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    Sandbox draft{isStale ? ' (stale)' : ''} · separate from historical Volve log
                  </p>
                </div>
                <Link
                  to="/"
                  className="inline-flex min-h-[34px] items-center rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                >
                  Operations
                </Link>
              </div>
              <div className="p-3.5">
                <dl className="env-dl">
                  <div>
                    <dt>Draft diameter &amp; ROP</dt>
                    <dd className="tabular-nums">
                      {draftParams.diam.toFixed(2)} in · {draftParams.rop.toFixed(2)} m/h
                    </dd>
                  </div>
                  <div>
                    <dt>Cuttings inflow (current / prev)</dt>
                    <dd className="tabular-nums">
                      {draftParams.rate.toFixed(2)} / {draftParams.rate_prev.toFixed(2)} m3/h
                    </dd>
                  </div>
                  <div>
                    <dt>Load / wash / bulk / route</dt>
                    <dd className="tabular-nums">
                      {draftParams.load.toFixed(2)} · {draftParams.wash.toFixed(2)} · {draftParams.bulk.toFixed(2)} · {draftParams.route.toFixed(2)}
                    </dd>
                  </div>
                  <div>
                    <dt>Geology &amp; rate support</dt>
                    <dd className={geoOodKeys.length > 0 ? 'font-mono-id text-[var(--warning)]' : 'text-[var(--success)]'}>
                      {geoOodKeys.length > 0 ? geoOodKeys.join(', ') : 'Inside F15 bounds'}
                    </dd>
                  </div>
                </dl>
              </div>
            </section>
          )}

          <section className="panel-surface overflow-hidden">
            <div className="panel-head-strip flex items-start justify-between gap-2 px-4 py-3">
              <div>
                <h2 className="text-[17px] font-semibold text-[var(--ink)]">Geometric rate calculator</h2>
                <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                  Separates nominal rock volume rate from estimated surface cuttings inflow.
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetCalcToScenario}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Defaults</span>
              </button>
            </div>

            <div className="space-y-3 p-4">
              {/* Compact provenance strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-control)] border border-[var(--line)] bg-[var(--surface-subtle)] px-3 py-2 text-xs">
                <span className="font-medium text-[var(--ink-secondary)]">
                  Input source:{' '}
                  <strong className="text-[var(--ink)]">
                    {geologyContext.source === 'historical_interval'
                      ? `Loaded historical interval (${geologyContext.caseId} ${geologyContext.depthSpanLabel})`
                      : 'Scenario defaults'}
                  </strong>
                </span>
                {geologyContext.intervalSourceId && (
                  <span className="font-mono-id text-xs text-[var(--ink-muted)]">
                    {geologyContext.intervalSourceId}
                  </span>
                )}
              </div>

              {diamMismatch && (
                <div
                  role="note"
                  className="flex items-start gap-2 rounded-[var(--radius-control)] border border-[var(--warning-line)] bg-[var(--warning-soft)] p-3 text-xs text-[var(--warning)]"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    Context separation active: viewing <strong>{activeCase} ({caseSummary.diam} in)</strong>, while calculator holds{' '}
                    <strong>{calcDiam.toFixed(2)} in</strong>. Case tabs never overwrite scenario inputs automatically.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="calc-diam" className="block text-xs font-semibold text-[var(--ink)]">
                    Hole diameter (in)
                  </label>
                  <input
                    id="calc-diam"
                    type="number"
                    step="0.25"
                    min="0.1"
                    value={Number(calcDiam.toFixed(2))}
                    onChange={(e) => setCalcDiam(Math.max(0.01, Number(e.target.value) || 0.01))}
                    className="tabular-nums mt-1 min-h-[40px] w-full rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] px-2.5 text-[14px]"
                  />
                </div>
                <div>
                  <label htmlFor="calc-rop" className="block text-xs font-semibold text-[var(--ink)]">
                    ROP (m/h)
                  </label>
                  <input
                    id="calc-rop"
                    type="number"
                    step="0.5"
                    min="0.1"
                    value={Number(calcRop.toFixed(2))}
                    onChange={(e) => setCalcRop(Math.max(0.01, Number(e.target.value) || 0.01))}
                    className="tabular-nums mt-1 min-h-[40px] w-full rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] px-2.5 text-[14px]"
                  />
                </div>
                <div>
                  <label htmlFor="calc-load" className="block text-xs font-semibold text-[var(--ink)]">
                    Load fraction
                  </label>
                  <input
                    id="calc-load"
                    type="number"
                    step="0.05"
                    min="0.01"
                    max="1"
                    value={Number(calcLoad.toFixed(2))}
                    onChange={(e) => setCalcLoad(Math.min(1, Math.max(0.01, Number(e.target.value) || 0.01)))}
                    className="tabular-nums mt-1 min-h-[40px] w-full rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] px-2.5 text-[14px]"
                  />
                </div>
                <div>
                  <label htmlFor="calc-wash" className="block text-xs font-semibold text-[var(--ink)]">
                    Washout factor
                  </label>
                  <input
                    id="calc-wash"
                    type="number"
                    step="0.05"
                    min="0.5"
                    value={Number(calcWash.toFixed(2))}
                    onChange={(e) => setCalcWash(Math.max(0.01, Number(e.target.value) || 0.01))}
                    className="tabular-nums mt-1 min-h-[40px] w-full rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] px-2.5 text-[14px]"
                  />
                </div>
                <div>
                  <label htmlFor="calc-bulk" className="block text-xs font-semibold text-[var(--ink)]">
                    Bulk factor
                  </label>
                  <input
                    id="calc-bulk"
                    type="number"
                    step="0.05"
                    min="0.5"
                    value={Number(calcBulk.toFixed(2))}
                    onChange={(e) => setCalcBulk(Math.max(0.01, Number(e.target.value) || 0.01))}
                    className="tabular-nums mt-1 min-h-[40px] w-full rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] px-2.5 text-[14px]"
                  />
                </div>
                <div>
                  <label htmlFor="calc-route" className="block text-xs font-semibold text-[var(--ink)]">
                    Route fraction
                  </label>
                  <input
                    id="calc-route"
                    type="number"
                    step="0.05"
                    min="0"
                    max="1"
                    value={Number(calcRoute.toFixed(2))}
                    onChange={(e) => setCalcRoute(Math.min(1, Math.max(0, Number(e.target.value) || 0)))}
                    className="tabular-nums mt-1 min-h-[40px] w-full rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] px-2.5 text-[14px]"
                  />
                </div>
              </div>

              <div className="subtle-surface space-y-2 p-3 text-[13px]">
                <div className="flex items-baseline justify-between">
                  <span className="text-[var(--ink-secondary)]">Nominal rock rate (cylinder):</span>
                  <span className="tabular-nums font-semibold text-[var(--ink)]">
                    {nominalRockRateM3h.toFixed(2)} m3/h
                  </span>
                </div>
                <div className="flex items-baseline justify-between border-t border-[var(--line)] pt-2">
                  <span className="font-semibold text-[var(--ink)]">Estimated cuttings inflow:</span>
                  <span className="tabular-nums text-[18px] font-semibold text-[var(--brand)]">
                    {estimatedInflowM3h.toFixed(2)} m3/h
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={!draftParams || estimatedInflowM3h <= 0}
                onClick={handleApplyRate}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[var(--radius-control)] bg-[var(--brand)] px-4 py-2 text-[14px] font-semibold text-white hover:bg-[var(--brand-hover)] disabled:opacity-50"
              >
                Apply estimated rate to scenario
              </button>

              {applyFeedback && (
                <div
                  role="status"
                  className="flex items-start gap-2 rounded-[var(--radius-control)] border border-[var(--success-line)] bg-[var(--success-soft)] p-3 text-xs text-[var(--success)]"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{applyFeedback}</span>
                </div>
              )}
            </div>
          </section>

          <Disclosure title="Mud fluid log & formation tops" summary={`${fluidRows.length} fluid checks · ${caseTops.length} tops`}>
            <div className="space-y-3 text-xs">
              <p className="text-[var(--ink-secondary)]">
                <strong>Mud density caution:</strong> Logged F1C oil-based mud (Enviromul Yellow, 1.40 sg) is drilling fluid density, not cuttings bulk density or container capacity.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[var(--line)] text-[var(--ink-muted)]">
                      <th className="py-1 pr-2 font-semibold">Marker ({activeCase})</th>
                      <th className="py-1 pr-2 text-right font-semibold">MD (m)</th>
                      <th className="py-1 text-right font-semibold">TVD (m)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {caseTops.map((t) => (
                      <tr key={`${t.well}-${t.marker}-${t.source_line}`} className="border-b border-[var(--line)]">
                        <td className="py-1 pr-2 font-medium text-[var(--ink)]">{t.marker}</td>
                        <td className="tabular-nums py-1 pr-2 text-right">{formatNumber(t.md_m, 1)}</td>
                        <td className="tabular-nums py-1 text-right">{formatNumber(t.tvd_m, 1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </Disclosure>
        </aside>
      </div>

      {/* Full-width Drilling Intervals Table directly below upper 8/4 grid */}
      <section className="panel-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[17px] sm:text-[18px] font-semibold text-[var(--ink)]">
              Historical drilling intervals ({activeCase}: {caseIntervals.length} rows · 27 total across F15 &amp; F1C)
            </h2>
            <p className="mt-0.5 text-[14px] text-[var(--ink-secondary)]">
              Click &quot;Load to calc&quot; to transfer an interval&apos;s diameter and interval ROP into the calculator. Scenario rate updates only on explicit Apply.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="geo-interval-filter" className="sr-only">
              Filter by locator or MD
            </label>
            <input
              id="geo-interval-filter"
              type="search"
              value={intervalFilter}
              onChange={(e) => {
                setIntervalFilter(e.target.value);
                setIntervalPage(1);
              }}
              placeholder="Filter MD or locator…"
              className="min-h-[38px] w-48 rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] px-2.5 text-[13px] text-[var(--ink)]"
            />
            <button
              type="button"
              onClick={() => setShowAllIntervals((v) => !v)}
              className="min-h-[38px] rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            >
              {showAllIntervals ? 'Paginate (7/page)' : `Show all (${filteredIntervals.length})`}
            </button>
          </div>
        </div>

        <div className="mt-3 overflow-x-auto rounded-[var(--radius-control)] border border-[var(--line)]">
          <table className="w-full min-w-[680px] border-collapse text-left text-[13px]">
            <thead className="bg-[var(--surface-head)] text-[var(--ink-secondary)]">
              <tr>
                <th className="px-3 py-2.5 font-semibold">Locator</th>
                <th className="px-3 py-2.5 font-semibold">MD (m)</th>
                <th className="px-3 py-2.5 text-right font-semibold">Progress (m)</th>
                <th className="px-3 py-2.5 text-right font-semibold">Interval ROP</th>
                <th className="px-3 py-2.5 text-right font-semibold">Operator ROP</th>
                <th className="px-3 py-2.5 text-right font-semibold">Nominal (m3)</th>
                <th className="px-3 py-2.5 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {visibleIntervals.map((row) => {
                const isSelected = selectedSourceId === row.source_id;
                const opRop =
                  row.operator_rop_min !== null && row.operator_rop_max !== null
                    ? `${row.operator_rop_min.toFixed(1)}–${row.operator_rop_max.toFixed(1)}`
                    : 'Unknown';
                return (
                  <tr
                    key={row.source_id}
                    onClick={() => setSelectedSourceId(row.source_id)}
                    className={`border-t border-[var(--line)] cursor-pointer ${
                      isSelected ? 'bg-[var(--brand-soft)]/50' : 'hover:bg-[var(--surface-subtle)]'
                    }`}
                  >
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono-id font-medium text-[var(--ink)]">
                          R{row.report_index}:A{row.field_index}
                        </span>
                        <button
                          type="button"
                          aria-label={`Copy full source ID ${row.source_id}`}
                          title={row.source_id}
                          onClick={(e) => {
                            e.stopPropagation();
                            void copyLocator(row.source_id);
                          }}
                          className="rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
                        >
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        {copiedId === row.source_id && (
                          <span className="text-xs font-semibold text-[var(--brand)]">Copied</span>
                        )}
                      </div>
                    </td>
                    <td className="tabular-nums px-3 py-2">
                      {row.md_start}–{row.md_end} m
                    </td>
                    <td className="tabular-nums px-3 py-2 text-right">{row.progress_m} m</td>
                    <td className="tabular-nums px-3 py-2 text-right font-semibold">
                      {row.interval_rop_m_h.toFixed(2)} m/h
                    </td>
                    <td className="tabular-nums px-3 py-2 text-right text-[var(--ink-secondary)]">
                      {opRop}
                    </td>
                    <td className="tabular-nums px-3 py-2 text-right font-semibold">
                      {row.nominal_m3.toFixed(2)} m3
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleLoadIntervalToCalc(row);
                        }}
                        className="min-h-[34px] rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand)]"
                      >
                        Load to calc
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {!showAllIntervals && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-secondary)]">
            <span className="tabular-nums">
              Showing {startRow}–{endRow} of {filteredIntervals.length} ({activeCase} intervals)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={intervalPage <= 1}
                onClick={() => setIntervalPage((p) => Math.max(1, p - 1))}
                className="min-h-[36px] rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1 font-semibold disabled:opacity-45"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={intervalPage >= intervalTotalPages}
                onClick={() => setIntervalPage((p) => Math.min(intervalTotalPages, p + 1))}
                className="min-h-[36px] rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1 font-semibold disabled:opacity-45"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
