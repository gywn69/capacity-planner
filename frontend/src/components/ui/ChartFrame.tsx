import React, { useEffect, useRef, useState } from 'react';
import * as echarts from 'echarts';
import { Table } from 'lucide-react';

interface ChartFrameProps {
  title: string;
  caption?: React.ReactNode;
  sourceFootnote: React.ReactNode;
  option: echarts.EChartsCoreOption;
  height?: number;
  headerActions?: React.ReactNode;
  legendContent?: React.ReactNode;
  fallbackTable?: React.ReactNode;
  onChartClick?: (params: unknown) => void;
  ariaLabel?: string;
  /** Lets callers reach the ECharts instance (e.g. dataZoom actions) without re-initialising it. */
  onChartReady?: (chart: echarts.ECharts | null) => void;
  className?: string;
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
  onChartReady,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const instanceRef = useRef<echarts.ECharts | null>(null);
  const [showTable, setShowTable] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || showTable) return;
    const chart = echarts.init(el, undefined, { renderer: 'canvas' });
    instanceRef.current = chart;
    onChartReady?.(chart);

    const ro = new ResizeObserver(() => {
      chart.resize();
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      chart.dispose();
      instanceRef.current = null;
      onChartReady?.(null);
    };
    // onChartReady is intentionally excluded: re-initialising the canvas on every parent render would drop zoom state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showTable]);

  useEffect(() => {
    const chart = instanceRef.current;
    if (!chart || showTable) return;
    chart.setOption({ animation: false, ...option }, { notMerge: true, lazyUpdate: false });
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

  const computedAria = ariaLabel ?? (typeof caption === 'string' ? `${title}. ${caption}` : title);

  return (
    <section className={`panel-surface px-3.5 py-3 sm:px-4 sm:py-3.5 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-[260px]">
          <h2 className="text-[17px] sm:text-[18px] font-semibold leading-[1.25] tracking-[-0.015em] text-[var(--ink)]">
            {title}
          </h2>
          {caption && (
            <p className="mt-0.5 text-[14px] leading-[1.4] text-[var(--ink-secondary)]">{caption}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {headerActions}
          {fallbackTable && (
            <button
              type="button"
              onClick={() => setShowTable((prev) => !prev)}
              aria-pressed={showTable}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--ink)] hover:border-[var(--control-line)] hover:bg-[var(--surface-subtle)]"
            >
              <Table className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{showTable ? 'Show chart' : 'Data table'}</span>
            </button>
          )}
        </div>
      </div>

      {legendContent && (
        <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">{legendContent}</div>
      )}

      <div className="mt-1.5">
        {showTable && fallbackTable ? (
          <div className="overflow-x-auto rounded-[var(--radius-control)] border border-[var(--line)] bg-[var(--surface)]">
            {fallbackTable}
          </div>
        ) : (
          <div
            ref={containerRef}
            role="img"
            aria-label={computedAria}
            style={{ height: `${height}px`, width: '100%' }}
          />
        )}
      </div>

      <div className="mt-2 border-t border-[var(--line)] pt-1.5 text-xs leading-[1.45] text-[var(--ink-muted)]">
        {sourceFootnote}
      </div>
    </section>
  );
};
