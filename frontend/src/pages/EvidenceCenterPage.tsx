import React, { useEffect, useMemo, useState } from 'react';
import * as Tabs from '@radix-ui/react-tabs';
import type * as echarts from 'echarts';
import { Download, ExternalLink } from 'lucide-react';
import { api } from '../lib/api';
import { BASE_AXIS, BASE_TEXT_STYLE, BASE_TOOLTIP, CHART_COLORS } from '../lib/chartTheme';
import { formatNumber, RESIDUAL_RANGE_NOTE } from '../lib/format';
import type { BenchmarksResponse, EvidenceRegistryItem } from '../types/api';
import { ChartFrame } from '../components/ui/ChartFrame';
import { EmptyErrorState } from '../components/ui/EmptyErrorState';
import { RouteHeading } from '../components/ui/RouteHeading';
import { StatusBadge } from '../components/ui/StatusBadge';

interface EpisodeRow {
  episode: string;
  case_id: string;
  stream: string;
  window_start_utc: string;
  stop_utc: string;
  resume_utc: string;
  no_drill_h: number;
  progress_m: number;
  nominal_m3: number;
  drilling_h: number;
  locator_report_index_field: string;
  actual_initial_inventory: number | null;
  actual_capacity: number | null;
  actual_release_utc: string | null;
  evidence: string;
}

interface ActivityRow {
  case_id: string;
  docName: string;
  report_index: number;
  start_utc: string;
  end_utc: string;
  duration_h: number;
  md: number | null;
  phase: string | null;
  state: string | null;
  comments: string;
  source_id: string;
}

const PAGE_SIZE = 12;

export const EvidenceCenterPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [episodes, setEpisodes] = useState<EpisodeRow[]>([]);
  const [replayRows, setReplayRows] = useState<Array<Record<string, string | number | null>>>([]);
  const [activityRows, setActivityRows] = useState<ActivityRow[]>([]);
  const [registry, setRegistry] = useState<EvidenceRegistryItem[]>([]);
  const [benchmarks, setBenchmarks] = useState<BenchmarksResponse | null>(null);

  // Activity log filters & pagination
  const [actCaseFilter, setActCaseFilter] = useState<string>('ALL');
  const [actPage, setActPage] = useState(1);

  // Benchmark filters & pagination
  const [benchPhase, setBenchPhase] = useState<'phase6' | 'phase5' | 'phase4'>('phase6');
  const [benchTable, setBenchTable] = useState<string>('regression_validation');
  const [splitFilter, setSplitFilter] = useState<string>('ALL');
  const [benchPage, setBenchPage] = useState(1);
  const [expandedFinding, setExpandedFinding] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    Promise.all([
      api.getEvidence<EpisodeRow>('episodes'),
      api.getEvidence('replay_summary'),
      api.getEvidence<ActivityRow>('activity_clean'),
      api.listEvidence(),
      api.getBenchmarks(),
    ])
      .then(([epRes, repRes, actRes, regRes, bmRes]) => {
        if (!active) return;
        setEpisodes(epRes.rows);
        setReplayRows(repRes.rows);
        setActivityRows(actRes.rows);
        setRegistry(regRes.items);
        setBenchmarks(bmRes);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load evidence center.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const totalNoDrillH = useMemo(
    () => episodes.reduce((acc, r) => acc + Number(r.no_drill_h || 0), 0),
    [episodes]
  );

  const episodeChartOption = useMemo<echarts.EChartsCoreOption>(() => {
    if (episodes.length === 0) return {};
    return {
      animation: false,
      textStyle: BASE_TEXT_STYLE,
      grid: { left: 56, right: 24, top: 32, bottom: 38 },
      tooltip: { ...BASE_TOOLTIP, trigger: 'axis', axisPointer: { type: 'shadow' } },
      xAxis: {
        ...BASE_AXIS,
        type: 'category',
        data: episodes.map((e) => `${e.episode} (${e.case_id})`),
      },
      yAxis: {
        ...BASE_AXIS,
        type: 'value',
        name: 'Duration (h)',
      },
      series: [
        {
          name: 'No-drill interval (h, not all avoidable NPT)',
          type: 'bar',
          barMaxWidth: 36,
          itemStyle: { color: CHART_COLORS.danger, borderRadius: [4, 4, 0, 0] },
          data: episodes.map((e) => Number(e.no_drill_h)),
        },
        {
          name: 'Preceding drilling duration (h)',
          type: 'bar',
          barMaxWidth: 36,
          itemStyle: { color: CHART_COLORS.physics, borderRadius: [4, 4, 0, 0] },
          data: episodes.map((e) => Number(e.drilling_h)),
        },
      ],
    };
  }, [episodes]);

  const filteredActivity = useMemo(() => {
    if (actCaseFilter === 'ALL') return activityRows;
    return activityRows.filter((r) => r.case_id === actCaseFilter);
  }, [activityRows, actCaseFilter]);

  const actTotalPages = Math.max(1, Math.ceil(filteredActivity.length / PAGE_SIZE));
  const pagedActivity = filteredActivity.slice((actPage - 1) * PAGE_SIZE, actPage * PAGE_SIZE);
  const actStart = filteredActivity.length === 0 ? 0 : (actPage - 1) * PAGE_SIZE + 1;
  const actEnd = Math.min(filteredActivity.length, actPage * PAGE_SIZE);

  const phaseTables = useMemo(() => {
    if (!benchmarks) return [];
    if (benchPhase === 'phase6') {
      return [
        { key: 'regression_validation', label: 'Regression MAE/RMSE (n=16,000 option records/split)', data: benchmarks.phase6.regression_validation },
        { key: 'alarm_validation', label: 't0 Alarm Recall/FPR (n=4,000 scenarios/split)', data: benchmarks.phase6.alarm_validation },
        { key: 'decision_validation', label: 'Decision Policy Outcomes (n=4,000 scenarios/split)', data: benchmarks.phase6.decision_validation },
        { key: 'interval_coverage', label: 'Synthetic Residual Band Coverage', data: benchmarks.phase6.interval_coverage },
        { key: 'support_audit', label: 'Marginal Support Audit', data: benchmarks.phase6.support_audit },
      ];
    }
    if (benchPhase === 'phase5') {
      return [
        { key: 'regression_benchmark', label: 'Phase 5 Regression (option records)', data: benchmarks.phase5.regression_benchmark },
        { key: 'alarm_benchmark', label: 'Phase 5 Alarm Benchmark (scenarios)', data: benchmarks.phase5.alarm_benchmark },
        { key: 'decision_summary', label: 'Phase 5 Decision Summary (scenarios)', data: benchmarks.phase5.decision_summary },
        { key: 'learning_curve', label: 'Phase 5 Learning Curve', data: benchmarks.phase5.learning_curve },
      ];
    }
    return [
      { key: 'alarm_summary', label: 'Phase 4 Alarm Summary (12,096 scenarios)', data: benchmarks.phase4.alarm_summary },
      { key: 'decision_summary', label: 'Phase 4 Decision Summary', data: benchmarks.phase4.decision_summary },
      { key: 'paired_summary', label: 'Phase 4 Paired Weather vs Schedule', data: benchmarks.phase4.paired_summary },
      { key: 'weather_summary', label: 'Phase 4 Weather Method MAE', data: benchmarks.phase4.weather_summary },
    ];
  }, [benchmarks, benchPhase]);

  const activeBenchDataset = useMemo(
    () => phaseTables.find((t) => t.key === benchTable)?.data ?? phaseTables[0]?.data ?? null,
    [phaseTables, benchTable]
  );

  const availableSplits = useMemo(() => {
    if (!activeBenchDataset) return [];
    const splits = new Set<string>();
    activeBenchDataset.rows.forEach((r) => {
      if (typeof r.split === 'string') splits.add(r.split);
    });
    return Array.from(splits);
  }, [activeBenchDataset]);

  const filteredBenchRows = useMemo(() => {
    if (!activeBenchDataset) return [];
    if (splitFilter === 'ALL') return activeBenchDataset.rows;
    return activeBenchDataset.rows.filter((r) => r.split === splitFilter);
  }, [activeBenchDataset, splitFilter]);

  const benchTotalPages = Math.max(1, Math.ceil(filteredBenchRows.length / PAGE_SIZE));
  const pagedBenchRows = filteredBenchRows.slice((benchPage - 1) * PAGE_SIZE, benchPage * PAGE_SIZE);
  const benchStart = filteredBenchRows.length === 0 ? 0 : (benchPage - 1) * PAGE_SIZE + 1;
  const benchEnd = Math.min(filteredBenchRows.length, benchPage * PAGE_SIZE);

  // Bind Phase 6 chart directly to the selected split without cross-split pooling.
  const chartMeta = useMemo(() => {
    if (!benchmarks) return { title: '', option: {} as echarts.EChartsCoreOption, legend: null as React.ReactNode };
    if (benchPhase === 'phase6') {
      const targetSplit =
        splitFilter !== 'ALL' && availableSplits.includes(splitFilter)
          ? splitFilter
          : availableSplits.includes('fresh')
            ? 'fresh'
            : availableSplits[0] ?? 'validation';
      const splitLabel =
        splitFilter === 'ALL'
          ? `reference split: ${targetSplit} (select a split above to inspect others without pooling)`
          : `split: ${targetSplit}`;

      if (benchTable === 'alarm_validation') {
        const rows = benchmarks.phase6.alarm_validation.rows.filter((r) => r.split === targetSplit);
        return {
          title: `Phase 6 t0 alarm recall vs FPR (${splitLabel}, n = 4,000 scenarios)`,
          legend: (
            <>
              <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ink)]">
                <span className="inline-block h-3 w-3 rounded-sm bg-[var(--physics)]" aria-hidden="true" />
                Recall (%)
              </span>
              <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ink)]">
                <span className="inline-block h-3 w-3 rounded-sm bg-[var(--danger)]" aria-hidden="true" />
                False positive rate (%)
              </span>
            </>
          ),
          option: {
            animation: false,
            textStyle: BASE_TEXT_STYLE,
            grid: { left: 56, right: 24, top: 28, bottom: 38 },
            tooltip: { ...BASE_TOOLTIP, trigger: 'axis', axisPointer: { type: 'shadow' } },
            xAxis: { ...BASE_AXIS, type: 'category', data: rows.map((r) => String(r.policy)) },
            yAxis: { ...BASE_AXIS, type: 'value', name: 'Rate (%)', min: 0, max: 100 },
            series: [
              {
                name: 'Recall (%)',
                type: 'bar',
                barMaxWidth: 30,
                itemStyle: { color: CHART_COLORS.physics, borderRadius: [4, 4, 0, 0] },
                data: rows.map((r) => Number((Number(r.recall) * 100).toFixed(2))),
              },
              {
                name: 'FPR (%)',
                type: 'bar',
                barMaxWidth: 30,
                itemStyle: { color: CHART_COLORS.danger, borderRadius: [4, 4, 0, 0] },
                data: rows.map((r) => Number((Number(r.fpr) * 100).toFixed(2))),
              },
            ],
          } satisfies echarts.EChartsCoreOption,
        };
      }

      if (benchTable === 'decision_validation') {
        const rows = benchmarks.phase6.decision_validation.rows.filter((r) => r.split === targetSplit);
        return {
          title: `Phase 6 worse-than-Physics paired count (${splitLabel}, n = 4,000 scenarios)`,
          legend: (
            <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ink)]">
              <span className="inline-block h-3 w-3 rounded-sm bg-[var(--danger)]" aria-hidden="true" />
              Scenarios worse than Physics (lower is safer)
            </span>
          ),
          option: {
            animation: false,
            textStyle: BASE_TEXT_STYLE,
            grid: { left: 64, right: 24, top: 28, bottom: 38 },
            tooltip: { ...BASE_TOOLTIP, trigger: 'axis', axisPointer: { type: 'shadow' } },
            xAxis: { ...BASE_AXIS, type: 'category', data: rows.map((r) => String(r.policy)) },
            yAxis: { ...BASE_AXIS, type: 'value', name: 'Scenarios worse than Physics' },
            series: [
              {
                name: 'Worse than Physics',
                type: 'bar',
                barMaxWidth: 36,
                itemStyle: { color: CHART_COLORS.danger, borderRadius: [4, 4, 0, 0] },
                data: rows.map((r) => Number(r.worse_physics ?? 0)),
              },
            ],
          } satisfies echarts.EChartsCoreOption,
        };
      }

      if (benchTable === 'interval_coverage') {
        const rows = benchmarks.phase6.interval_coverage.rows.filter((r) => r.split === targetSplit);
        return {
          title: `Phase 6 empirical residual coverage (${splitLabel}, nominal 90% validation band)`,
          legend: (
            <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ink)]">
              <span className="inline-block h-3 w-3 rounded-sm bg-[var(--brand)]" aria-hidden="true" />
              Empirical coverage (%) vs 90% dashed line
            </span>
          ),
          option: {
            animation: false,
            textStyle: BASE_TEXT_STYLE,
            grid: { left: 56, right: 24, top: 28, bottom: 38 },
            tooltip: { ...BASE_TOOLTIP, trigger: 'axis', axisPointer: { type: 'shadow' } },
            xAxis: { ...BASE_AXIS, type: 'category', data: rows.map((r) => String(r.target)) },
            yAxis: { ...BASE_AXIS, type: 'value', name: 'Coverage (%)', min: 0, max: 100 },
            series: [
              {
                name: 'Coverage (%)',
                type: 'bar',
                barMaxWidth: 42,
                itemStyle: { color: CHART_COLORS.brand, borderRadius: [4, 4, 0, 0] },
                data: rows.map((r) => Number((Number(r.coverage) * 100).toFixed(2))),
                markLine: {
                  symbol: ['none', 'none'],
                  silent: true,
                  data: [{ yAxis: 90, lineStyle: { color: CHART_COLORS.ink, type: 'dashed', width: 1.5 } }],
                },
              },
            ],
          } satisfies echarts.EChartsCoreOption,
        };
      }

      if (benchTable === 'support_audit') {
        const rows = benchmarks.phase6.support_audit.rows.filter((r) => r.split === targetSplit);
        return {
          title: `Phase 6 marginal support check (${splitLabel}, out-of-range share %)`,
          legend: null,
          option: {
            animation: false,
            textStyle: BASE_TEXT_STYLE,
            grid: { left: 56, right: 24, top: 28, bottom: 52 },
            tooltip: { ...BASE_TOOLTIP, trigger: 'axis', axisPointer: { type: 'shadow' } },
            xAxis: { ...BASE_AXIS, type: 'category', data: rows.slice(0, 10).map((r) => String(r.feature ?? r.key ?? '')) },
            yAxis: { ...BASE_AXIS, type: 'value', name: 'Out-of-bounds (%)', min: 0, max: 100 },
            series: [
              {
                name: 'Outside bounds (%)',
                type: 'bar',
                barMaxWidth: 32,
                itemStyle: { color: CHART_COLORS.warning, borderRadius: [4, 4, 0, 0] },
                data: rows.slice(0, 10).map((r) => Number((Number(r.outside_rate ?? r.out_of_range_frac ?? 0) * 100).toFixed(2))),
              },
            ],
          } satisfies echarts.EChartsCoreOption,
        };
      }

      const splitRows = benchmarks.phase6.regression_validation.rows.filter((r) => r.split === targetSplit);
      const targets = ['full', 'release', 'blocked'];
      const seriesFor = (model: string, label: string, color: string) => ({
        name: label,
        type: 'bar',
        itemStyle: { color, borderRadius: [4, 4, 0, 0] },
        data: targets.map((t) => {
          const row = splitRows.find((r) => r.target === t && r.model === model);
          return row ? Number(row.MAE) : 0;
        }),
      });
      return {
        animation: false,
        title: `Phase 6 MAE by target & model (${splitLabel}, n = 16,000 option records)`,
        legend: (
          <>
            <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ink)]">
              <span className="inline-block h-3 w-3 rounded-sm bg-[var(--physics)]" aria-hidden="true" />
              Physics (lowest MAE on fresh F1C targets)
            </span>
            <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ink)]">
              <span className="inline-block h-3 w-3 rounded-sm bg-[var(--pure-ml)]" aria-hidden="true" />
              Pure ML
            </span>
            <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ink)]">
              <span className="inline-block h-3 w-3 rounded-sm bg-[var(--hybrid)]" aria-hidden="true" />
              Hybrid
            </span>
          </>
        ),
        option: {
          animation: false,
          textStyle: BASE_TEXT_STYLE,
          grid: { left: 64, right: 24, top: 24, bottom: 38 },
          tooltip: { ...BASE_TOOLTIP, trigger: 'axis', axisPointer: { type: 'shadow' } },
          xAxis: { ...BASE_AXIS, type: 'category', data: ['Time to full (h)', 'First discharge (h)', 'Blocked equiv. (h)'] },
          yAxis: {
            ...BASE_AXIS,
            type: 'value',
            name: `${targetSplit} MAE (h, lower is better)`,
            nameLocation: 'middle',
            nameGap: 42,
          },
          series: [
            seriesFor('physics', 'Physics', CHART_COLORS.physics),
            seriesFor('pure_ml', 'Pure ML', CHART_COLORS.pureMl),
            seriesFor('hybrid', 'Hybrid', CHART_COLORS.hybrid),
          ],
        } satisfies echarts.EChartsCoreOption,
      };
    }
    if (benchPhase === 'phase5') {
      const lcRows = benchmarks.phase5.learning_curve.rows;
      return {
        title: 'Phase 5 training size learning curve (validation MAE, lower is better)',
        legend: null,
        option: {
          animation: false,
          textStyle: BASE_TEXT_STYLE,
          grid: { left: 64, right: 24, top: 28, bottom: 38 },
          tooltip: { ...BASE_TOOLTIP, trigger: 'axis' },
          xAxis: { ...BASE_AXIS, type: 'category', data: lcRows.map((r) => `${r.training_scenarios} scen.`) },
          yAxis: { ...BASE_AXIS, type: 'value', name: 'Validation MAE (h)' },
          series: [
            {
              name: 'Validation MAE (h)',
              type: 'line',
              symbolSize: 8,
              lineStyle: { color: CHART_COLORS.pureMl, width: 2.5 },
              itemStyle: { color: CHART_COLORS.pureMl },
              data: lcRows.map((r) => Number(r.validation_MAE_h)),
            },
          ],
        } satisfies echarts.EChartsCoreOption,
      };
    }
    const p4Rows = benchmarks.phase4.decision_summary.rows;
    return {
      title: 'Phase 4 mean simulated stop duration by policy (n = 12,096 scenarios)',
      legend: null,
      option: {
        animation: false,
        textStyle: BASE_TEXT_STYLE,
        grid: { left: 64, right: 24, top: 28, bottom: 38 },
        tooltip: { ...BASE_TOOLTIP, trigger: 'axis', axisPointer: { type: 'shadow' } },
        xAxis: { ...BASE_AXIS, type: 'category', data: p4Rows.map((r) => String(r.policy)) },
        yAxis: { ...BASE_AXIS, type: 'value', name: 'Mean stop duration (h)' },
        series: [
          {
            name: 'Mean stop (h)',
            type: 'bar',
            barMaxWidth: 40,
            itemStyle: { color: CHART_COLORS.physics, borderRadius: [4, 4, 0, 0] },
            data: p4Rows.map((r) => Number(r.mean_stop_h)),
          },
        ],
      } satisfies echarts.EChartsCoreOption,
    };
  }, [benchmarks, benchPhase, benchTable, splitFilter, availableSplits]);

  if (loading) {
    return (
      <div className="space-y-3.5">
        <RouteHeading title="Evidence Center" subtitle="Case timelines, Phase 4/5/6 benchmarks, and raw downloads" />
        <EmptyErrorState
          variant="loading"
          title="Loading research evidence and benchmarks"
          description="Fetching Phase 3 DDR extracts and Phase 4/5/6 benchmark tables."
        />
      </div>
    );
  }

  if (error || !benchmarks) {
    return (
      <div className="space-y-3.5">
        <RouteHeading title="Evidence Center" subtitle="Case timelines, Phase 4/5/6 benchmarks, and raw downloads" />
        <EmptyErrorState
          variant="error"
          title="Failed to load evidence registry"
          description={error ?? 'Benchmark data unavailable.'}
        />
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      <RouteHeading
        title="Evidence Center"
        subtitle="Traceable historical DDR episodes, split-separated benchmarks, balanced limitations, and allowlisted source archives"
      />

      <Tabs.Root defaultValue="benchmarks" className="space-y-3.5">
        <Tabs.List
          aria-label="Evidence Center sections"
          className="inline-flex flex-wrap gap-1.5 rounded-[var(--radius-panel)] border border-[var(--line)] bg-[var(--surface)] p-1.5"
        >
          <Tabs.Trigger
            value="timelines"
            className="min-h-[40px] rounded-[var(--radius-control)] px-4 py-2 text-[14px] font-semibold text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] data-[state=active]:bg-[var(--brand-soft)] data-[state=active]:text-[var(--brand)]"
          >
            Case timelines &amp; logs
          </Tabs.Trigger>
          <Tabs.Trigger
            value="benchmarks"
            className="min-h-[40px] rounded-[var(--radius-control)] px-4 py-2 text-[14px] font-semibold text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] data-[state=active]:bg-[var(--brand-soft)] data-[state=active]:text-[var(--brand)]"
          >
            Benchmarks (Phase 4/5/6)
          </Tabs.Trigger>
          <Tabs.Trigger
            value="sources"
            className="min-h-[40px] rounded-[var(--radius-control)] px-4 py-2 text-[14px] font-semibold text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] data-[state=active]:bg-[var(--brand-soft)] data-[state=active]:text-[var(--brand)]"
          >
            Sources, claims &amp; raw downloads
          </Tabs.Trigger>
        </Tabs.List>

        {/* Tab 1: Case timelines & logs */}
        <Tabs.Content value="timelines" className="space-y-3.5">
          <ChartFrame
            title={`Historical Volve no-drill episodes (${episodes.length} episodes, ${totalNoDrillH.toFixed(2)} h total)`}
            caption="74.75 h historical no-drill intervals are not entirely avoidable NPT or recoverable cash savings; initial fill, capacity, and skip release UTC are unknown (null)."
            sourceFootnote="Source: evidence/phase3/episodes.csv extracted from Volve_extracted_reports.zip."
            option={episodeChartOption}
            height={250}
            fallbackTable={
              <table className="w-full border-collapse text-left text-[13px]">
                <thead className="bg-[var(--surface-head)]">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Episode</th>
                    <th className="px-3 py-2 font-semibold">Stream</th>
                    <th className="px-3 py-2 text-right font-semibold">No-drill (h)</th>
                    <th className="px-3 py-2 text-right font-semibold">Drilling (h)</th>
                    <th className="px-3 py-2 font-semibold">Initial fill / Cap / Release</th>
                  </tr>
                </thead>
                <tbody>
                  {episodes.map((e) => (
                    <tr key={e.episode} className="border-t border-[var(--line)]">
                      <td className="px-3 py-2 font-semibold">{e.episode}</td>
                      <td className="px-3 py-2">{e.stream}</td>
                      <td className="tabular-nums px-3 py-2 text-right">{Number(e.no_drill_h).toFixed(2)}</td>
                      <td className="tabular-nums px-3 py-2 text-right">{Number(e.drilling_h).toFixed(2)}</td>
                      <td className="px-3 py-2 text-[var(--ink-muted)]">Unknown (null)</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            }
          />

          <section className="panel-surface p-4 sm:p-5">
            <h2 className="text-[17px] sm:text-[18px] font-semibold text-[var(--ink)]">Episode evidence ledger</h2>
            <div className="mt-3 overflow-x-auto rounded-[var(--radius-control)] border border-[var(--line)]">
              <table className="w-full min-w-[740px] border-collapse text-left text-[13px]">
                <thead className="bg-[var(--surface-head)] text-[var(--ink-secondary)]">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">Episode</th>
                    <th className="px-3 py-2.5 font-semibold">Stream</th>
                    <th className="px-3 py-2.5 font-semibold">Stop to Resume (UTC)</th>
                    <th className="px-3 py-2.5 text-right font-semibold">No-drill</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Nominal rock</th>
                    <th className="px-3 py-2.5 font-semibold">Initial fill / Cap / Release</th>
                    <th className="px-3 py-2.5 font-semibold">Locator</th>
                  </tr>
                </thead>
                <tbody>
                  {episodes.map((ep) => (
                    <tr key={ep.episode} className="border-t border-[var(--line)]">
                      <td className="px-3 py-2.5 font-semibold text-[var(--ink)]">{ep.episode}</td>
                      <td className="px-3 py-2.5">{ep.stream}</td>
                      <td className="tabular-nums px-3 py-2.5">
                        {ep.stop_utc.slice(0, 16)} to {ep.resume_utc.slice(0, 16)}
                      </td>
                      <td className="tabular-nums px-3 py-2.5 text-right font-semibold">
                        {Number(ep.no_drill_h).toFixed(2)} h
                      </td>
                      <td className="tabular-nums px-3 py-2.5 text-right">
                        {Number(ep.nominal_m3).toFixed(2)} m3
                      </td>
                      <td className="px-3 py-2.5 text-[var(--ink-muted)]">
                        {ep.actual_initial_inventory === null && ep.actual_capacity === null && ep.actual_release_utc === null
                          ? 'Unknown (null in DDR)'
                          : 'Recorded'}
                      </td>
                      <td className="font-mono-id px-3 py-2.5">{ep.locator_report_index_field}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel-surface p-4 sm:p-5">
            <h2 className="text-[17px] sm:text-[18px] font-semibold text-[var(--ink)]">
              Phase 3 conditioned replay summary ({replayRows.length} rows)
            </h2>
            <div className="mt-3 overflow-x-auto rounded-[var(--radius-control)] border border-[var(--line)]">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead className="bg-[var(--surface-head)] text-[var(--ink-secondary)]">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Episode</th>
                    <th className="px-3 py-2 font-semibold">Method</th>
                    <th className="px-3 py-2 text-right font-semibold">Scenarios</th>
                    <th className="px-3 py-2 text-right font-semibold">Alarm before stop</th>
                    <th className="px-3 py-2 text-right font-semibold">Median lead (min)</th>
                  </tr>
                </thead>
                <tbody>
                  {replayRows.map((r, i) => (
                    <tr key={i} className="border-t border-[var(--line)]">
                      <td className="px-3 py-2 font-medium">{String(r.episode)}</td>
                      <td className="px-3 py-2">{String(r.method)}</td>
                      <td className="tabular-nums px-3 py-2 text-right">{String(r.scenarios)}</td>
                      <td className="tabular-nums px-3 py-2 text-right">{String(r.alarm_before_stop)}</td>
                      <td className="tabular-nums px-3 py-2 text-right">{formatNumber(Number(r.median_lead_min), 1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel-surface p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[17px] sm:text-[18px] font-semibold text-[var(--ink)]">
                  DDR activity log ({filteredActivity.length} rows)
                </h2>
                <p className="text-[14px] text-[var(--ink-secondary)]">
                  Historical WITSML report extract (<span className="font-mono-id">activity_clean.csv</span>).
                </p>
              </div>
              <div className="flex items-center gap-2">
                {(['ALL', 'F15', 'F1C'] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={actCaseFilter === c}
                    onClick={() => {
                      setActCaseFilter(c);
                      setActPage(1);
                    }}
                    className={`min-h-[36px] rounded-[var(--radius-control)] border px-3 py-1 text-xs font-semibold ${
                      actCaseFilter === c
                        ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                        : 'border-[var(--line-strong)] bg-[var(--surface)] text-[var(--ink-secondary)]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 overflow-x-auto rounded-[var(--radius-control)] border border-[var(--line)]">
              <table className="w-full min-w-[760px] border-collapse text-left text-[13px]">
                <thead className="bg-[var(--surface-head)] text-[var(--ink-secondary)]">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Case</th>
                    <th className="px-3 py-2 font-semibold">Start UTC</th>
                    <th className="px-3 py-2 text-right font-semibold">Duration</th>
                    <th className="px-3 py-2 text-right font-semibold">MD (m)</th>
                    <th className="px-3 py-2 font-semibold">DDR remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedActivity.map((row) => (
                    <tr key={row.source_id} className="border-t border-[var(--line)]">
                      <td className="px-3 py-2 font-semibold">{row.case_id}</td>
                      <td className="tabular-nums px-3 py-2 whitespace-nowrap">{row.start_utc.slice(0, 16)}</td>
                      <td className="tabular-nums px-3 py-2 text-right">{Number(row.duration_h).toFixed(2)} h</td>
                      <td className="tabular-nums px-3 py-2 text-right">
                        {row.md !== null ? `${row.md} m` : 'Unknown'}
                      </td>
                      <td className="px-3 py-2 text-[var(--ink-secondary)]">{row.comments}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-[var(--ink-secondary)]">
              <span className="tabular-nums">
                Showing {actStart}–{actEnd} of {filteredActivity.length} · Page {actPage} of {actTotalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={actPage <= 1}
                  onClick={() => setActPage((p) => Math.max(1, p - 1))}
                  className="min-h-[36px] rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1 font-semibold disabled:opacity-45"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={actPage >= actTotalPages}
                  onClick={() => setActPage((p) => Math.min(actTotalPages, p + 1))}
                  className="min-h-[36px] rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1 font-semibold disabled:opacity-45"
                >
                  Next
                </button>
              </div>
            </div>
          </section>
        </Tabs.Content>

        {/* Tab 2: Benchmarks (Phase 4/5/6) */}
        <Tabs.Content value="benchmarks" className="space-y-3.5">
          {/* Unified hairline-divided 4-finding strip (no nested repetitive cards) */}
          <section className="panel-surface overflow-hidden">
            <div className="kpi-band-bg grid grid-cols-1 divide-y divide-[var(--line)] md:grid-cols-2 md:divide-x xl:grid-cols-4 xl:divide-y-0">
              {benchmarks.summary_findings.map((finding) => {
                const showFull = Boolean(expandedFinding[finding.id]);
                return (
                  <div key={finding.id} className="flex flex-col justify-between p-4">
                    <div>
                      <p className="text-xs font-semibold text-[var(--ink-muted)]">{finding.title}</p>
                      <p className="tabular-nums mt-1 text-[18px] font-semibold leading-snug text-[var(--ink)]">
                        {finding.value}
                      </p>
                      <p className={`mt-1 text-[13px] text-[var(--ink-secondary)] ${showFull ? '' : 'line-clamp-2'}`}>
                        {finding.detail}
                      </p>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[var(--line)] pt-2">
                      <span className="font-mono-id truncate text-xs text-[var(--ink-muted)]" title={finding.source_file}>
                        {finding.source_file}
                      </span>
                      <button
                        type="button"
                        aria-expanded={showFull}
                        onClick={() => setExpandedFinding((p) => ({ ...p, [finding.id]: !p[finding.id] }))}
                        className="shrink-0 text-xs font-semibold text-[var(--brand)] underline hover:no-underline"
                      >
                        {showFull ? 'Less' : 'Note'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Glass surface 2 of max 2 (R-10): Phase & table filters */}
          <section className="glass-surface flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-panel)] border px-4 py-2">
            <div className="flex flex-wrap items-center gap-2">
              {(['phase6', 'phase5', 'phase4'] as const).map((ph) => (
                <button
                  key={ph}
                  type="button"
                  aria-pressed={benchPhase === ph}
                  onClick={() => {
                    setBenchPhase(ph);
                    setSplitFilter('ALL');
                    setBenchPage(1);
                    setBenchTable(
                      ph === 'phase6'
                        ? 'regression_validation'
                        : ph === 'phase5'
                          ? 'regression_benchmark'
                          : 'alarm_summary'
                    );
                  }}
                  className={`min-h-[38px] rounded-[var(--radius-control)] border px-3.5 py-1.5 text-xs font-semibold ${
                    benchPhase === ph
                      ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                      : 'border-[var(--line-strong)] bg-[var(--surface)] text-[var(--ink-secondary)]'
                  }`}
                >
                  {ph.toUpperCase()}
                </button>
              ))}

              <label htmlFor="bench-table-select" className="ml-1 text-xs font-semibold text-[var(--ink-secondary)]">
                Table:
              </label>
              <select
                id="bench-table-select"
                value={benchTable}
                onChange={(e) => {
                  setBenchTable(e.target.value);
                  setSplitFilter('ALL');
                  setBenchPage(1);
                }}
                className="min-h-[38px] max-w-full rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] px-3 py-1 text-[13px] font-medium text-[var(--ink)]"
              >
                {phaseTables.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </select>

              {availableSplits.length > 0 && (
                <>
                  <label htmlFor="bench-split-select" className="ml-1 text-xs font-semibold text-[var(--ink-secondary)]">
                    Split:
                  </label>
                  <select
                    id="bench-split-select"
                    value={splitFilter}
                    onChange={(e) => {
                      setSplitFilter(e.target.value);
                      setBenchPage(1);
                    }}
                    className="min-h-[38px] rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] px-3 py-1 text-[13px] font-medium text-[var(--ink)]"
                  >
                    <option value="ALL">All splits ({availableSplits.length})</option>
                    {availableSplits.map((sp) => (
                      <option key={sp} value={sp}>
                        {sp}
                      </option>
                    ))}
                  </select>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setSplitFilter('ALL');
                setBenchPage(1);
              }}
              className="min-h-[38px] rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            >
              Clear filters
            </button>
          </section>

          <ChartFrame
            title={chartMeta.title}
            caption={benchmarks[benchPhase].denominator_note}
            sourceFootnote={`Source: ${benchmarks[benchPhase].label}. Splits remain strictly separated without cross-split pooling. Synthetic residual ranges reflect ${RESIDUAL_RANGE_NOTE}.`}
            option={chartMeta.option}
            height={268}
            legendContent={chartMeta.legend ?? undefined}
          />

          {activeBenchDataset && (
            <section className="panel-surface p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-[17px] sm:text-[18px] font-semibold text-[var(--ink)]">
                    {activeBenchDataset.title}
                  </h2>
                  <p className="mt-0.5 text-[14px] text-[var(--ink-secondary)]">
                    {activeBenchDataset.evidence_class} · {activeBenchDataset.limitations}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge tone="neutral">
                    Showing {benchStart}–{benchEnd} of {filteredBenchRows.length}
                  </StatusBadge>
                  <a
                    href={`/api/evidence/${activeBenchDataset.name}/download`}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>CSV</span>
                  </a>
                </div>
              </div>

              <div className="mt-3 max-h-[440px] overflow-auto rounded-[var(--radius-control)] border border-[var(--line)]">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead className="sticky top-0 bg-[var(--surface-head)] text-[var(--ink-secondary)]">
                    <tr>
                      {activeBenchDataset.columns.map((col) => (
                        <th key={col} className="whitespace-nowrap px-3 py-2.5 font-semibold">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {pagedBenchRows.map((row, idx) => (
                      <tr key={idx} className="border-t border-[var(--line)]">
                        {activeBenchDataset.columns.map((col) => {
                          const v = row[col];
                          return (
                            <td key={col} className="tabular-nums whitespace-nowrap px-3 py-2">
                              {v === null || v === undefined
                                ? 'null'
                                : typeof v === 'number'
                                  ? Number.isInteger(v)
                                    ? v
                                    : v.toFixed(4)
                                  : String(v)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-secondary)]">
                <span className="tabular-nums">
                  Showing {benchStart}–{benchEnd} of {filteredBenchRows.length} ({activeBenchDataset.row_count} total in table) · Page {benchPage} of {benchTotalPages} · Source:{' '}
                  <span className="font-mono-id">{activeBenchDataset.source_file}</span>
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={benchPage <= 1}
                    onClick={() => setBenchPage((p) => Math.max(1, p - 1))}
                    className="min-h-[36px] rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1 font-semibold disabled:opacity-45"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={benchPage >= benchTotalPages}
                    onClick={() => setBenchPage((p) => Math.min(benchTotalPages, p + 1))}
                    className="min-h-[36px] rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1 font-semibold disabled:opacity-45"
                  >
                    Next
                  </button>
                </div>
              </div>
            </section>
          )}
        </Tabs.Content>

        {/* Tab 3: Sources, claims & raw downloads */}
        <Tabs.Content value="sources" className="space-y-3.5">
          <section className="panel-surface overflow-hidden">
            <div className="grid grid-cols-1 divide-y divide-[var(--line)] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
              <div className="p-4 sm:p-5">
                <h2 className="text-[17px] sm:text-[18px] font-semibold text-[var(--ink)]">
                  Allowed &amp; verified claims
                </h2>
                <ul className="mt-2 list-disc space-y-1.5 pl-4 text-[14px] text-[var(--ink-secondary)]">
                  <li>Volve F15 (6.5 h) and F1C (14 / 48.25 / 6 h) DDR logs + 274 ERA5 hourly records anchor the problem context.</li>
                  <li>Physics achieves lowest fresh MAE across all 3 targets in Phase 6 (16,000 option records per split).</li>
                  <li>Guarded policy records 0 / 12,000 AI switches on F1C splits because all fail marginal F15 support.</li>
                  <li>Pure ML reduces mean proxy cost slightly but worsens 2,172 / 4,000 paired fresh F1C scenarios vs Physics.</li>
                </ul>
              </div>

              <div className="p-4 sm:p-5">
                <h2 className="text-[17px] sm:text-[18px] font-semibold text-[var(--ink)]">
                  Unsupported / forbidden claims &amp; prior art
                </h2>
                <ul className="mt-2 list-disc space-y-1.5 pl-4 text-[14px] text-[var(--ink-secondary)]">
                  <li>No claims of actual rig cash savings, actual NPT reduction, or verified field deployment.</li>
                  <li>50 t transferred in F1C is mass, not tank capacity; 74.75 h historical no-drill is not all recoverable.</li>
                  <li>Prior art acknowledged: WO2022245411A1 (free cuttings storage time), SPE-192793-MS (skip-and-ship logistics).</li>
                  <li>All actual decisions remain HOLD; actual HSSE clearance remains unknown.</li>
                </ul>
              </div>
            </div>
          </section>

          <section className="panel-surface p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[17px] sm:text-[18px] font-semibold text-[var(--ink)]">
                  Allowlisted evidence &amp; raw file downloads ({registry.length} artifacts)
                </h2>
                <p className="mt-0.5 text-[14px] text-[var(--ink-secondary)]">
                  Explicit server-side allowlist only; path traversal is blocked.
                </p>
              </div>
              <a
                href="/api/evidence/volve_raw_zip/download"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-[var(--radius-control)] bg-[var(--brand)] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[var(--brand-hover)]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download Volve_extracted_reports.zip</span>
              </a>
            </div>

            <div className="mt-4 overflow-x-auto rounded-[var(--radius-control)] border border-[var(--line)]">
              <table className="w-full min-w-[760px] border-collapse text-left text-[13px]">
                <thead className="bg-[var(--surface-head)] text-[var(--ink-secondary)]">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">Artifact</th>
                    <th className="px-3 py-2.5 font-semibold">Source path</th>
                    <th className="px-3 py-2.5 font-semibold">Evidence class &amp; limitations</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Rows / Size</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Download</th>
                  </tr>
                </thead>
                <tbody>
                  {registry.map((item) => (
                    <tr key={item.name} className="border-t border-[var(--line)]">
                      <td className="px-3 py-2.5 font-semibold text-[var(--ink)]">{item.title}</td>
                      <td className="font-mono-id px-3 py-2.5 text-[var(--ink-secondary)]">{item.source_file}</td>
                      <td className="px-3 py-2.5 text-[var(--ink-secondary)]">
                        <span className="font-medium text-[var(--ink)]">{item.evidence_class}.</span> {item.limitations}
                      </td>
                      <td className="tabular-nums px-3 py-2.5 text-right">
                        {item.row_count !== null ? `${item.row_count} rows` : `${Math.round(item.size_bytes / 1024)} KB`}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <a
                          href={`/api/evidence/${item.name}/download`}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{item.format.toUpperCase()}</span>
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex flex-wrap gap-4 text-[13px] text-[var(--ink-secondary)]">
              <a
                href="https://www.equinor.com/energy/volve-data-sharing"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[var(--brand)] underline"
              >
                <span>Equinor Volve Data Sharing</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a
                href="https://huggingface.co/datasets/bengsoon/volve_daily_drilling_report"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[var(--brand)] underline"
              >
                <span>Volve DDR Mirror</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a
                href="https://developers.google.com/earth-engine/datasets/catalog/ECMWF_ERA5_HOURLY"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[var(--brand)] underline"
              >
                <span>ECMWF ERA5 Hourly</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </section>
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
};
