import React, { useEffect, useRef, useState } from 'react';
import * as echarts from 'echarts';
import { Table } from 'lucide-react';

interface ChartFrameProps {
  title: string;
  caption: string;
  sourceFootnote: string;
  option: echarts.EChartsCoreOption;
  height?: number;
  headerActions?: React.ReactNode;
  legendContent?: React.ReactNode;
  fallbackTable?: React.ReactNode;
  onChartClick?: (params: unknown) => void;
  ariaLabel?: string;
}

export const ChartFrame: React.FC<ChartFrameProps> = ({
  title,
  caption,
  sourceFootnote,
  option,
  height = 320,
  headerActions,
  legendContent,
  fallbackTable,
  onChartClick,
  ariaLabel,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const instanceRef = useRef<echarts.ECharts | null>(null);
  const [showTable, setShowTable] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || showTable) return;
    const chart = echarts.init(el, undefined, { renderer: 'canvas' });
    instanceRef.current = chart;

    const ro = new ResizeObserver(() => {
      chart.resize();
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      chart.dispose();
      instanceRef.current = null;
    };
  }, [showTable]);

  useEffect(() => {
    const chart = instanceRef.current;
    if (!chart || showTable) return;
    chart.setOption(option, { notMerge: true, lazyUpdate: false });
  }, [option, showTable]);

  useEffect(() => {
    const chart = instanceRef.current;
    if (!chart || !onChartClick || showTable) return;
    chart.off('click');
    chart.on('click', onChartClick);
    return () => {
      chart.off('click');
    };
  }, [onChartClick, showTable]);

  return (
    <section className="panel-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold leading-[1.35] text-[var(--ink)]">{title}</h2>
          <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">{caption}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {headerActions}
          {fallbackTable && (
            <button
              type="button"
              onClick={() => setShowTable((prev) => !prev)}
              aria-pressed={showTable}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--control-line)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            >
              <Table className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{showTable ? 'Show chart' : 'Data table'}</span>
            </button>
          )}
        </div>
      </div>

      {legendContent && <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">{legendContent}</div>}

      <div className="mt-3">
        {showTable && fallbackTable ? (
          <div className="overflow-x-auto rounded-[var(--radius-control)] border border-[var(--line)] bg-[var(--surface)]">
            {fallbackTable}
          </div>
        ) : (
          <div
            ref={containerRef}
            role="img"
            aria-label={ariaLabel ?? `${title}. ${caption}`}
            style={{ height: `${height}px`, width: '100%' }}
          />
        )}
      </div>

      <p className="mt-3 border-t border-[var(--line)] pt-2.5 text-xs text-[var(--ink-muted)]">{sourceFootnote}</p>
    </section>
  );
};
