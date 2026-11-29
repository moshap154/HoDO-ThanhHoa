import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { BarChart3, Flame, Sparkles } from 'lucide-react';
import type {
  IncenseTribute,
  MemberWallet,
  PlacedHallOffering,
} from '../types/genealogy';
import {
  computeWalletPeriodSeries,
  type WalletChartGranularity,
  type WalletChartMode,
  type WalletPeriodPoint,
} from '../utils/walletAnalytics';

interface WalletAnalyticsChartProps {
  wallet: MemberWallet;
  placedOfferings?: PlacedHallOffering[];
  tributes?: IncenseTribute[];
  compact?: boolean;
  reducedMotion?: boolean;
}

const GRANULARITY_OPTIONS: Array<{ id: WalletChartGranularity; label: string }> = [
  { id: 'month', label: 'Theo Tháng' },
  { id: 'quarter', label: 'Theo Quý' },
  { id: 'year', label: 'Theo Năm' },
];

const MODE_OPTIONS: Array<{ id: WalletChartMode; label: string }> = [
  { id: 'periodic', label: 'Trong kỳ' },
  { id: 'cumulative', label: 'Lũy kế' },
];

export const WalletAnalyticsChart: React.FC<WalletAnalyticsChartProps> = ({
  wallet,
  placedOfferings = [],
  tributes = [],
  compact = false,
  reducedMotion = false,
}) => {
  const [granularity, setGranularity] = useState<WalletChartGranularity>('month');
  const [mode, setMode] = useState<WalletChartMode>('periodic');
  const [includeSampleBaseline, setIncludeSampleBaseline] = useState<boolean>(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [chartWidth, setChartWidth] = useState<number>(compact ? 420 : 760);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const w = Math.floor(el.getBoundingClientRect().width);
      if (w > 220) {
        setChartWidth(w);
      }
    };

    updateWidth();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const series = useMemo(
    () =>
      computeWalletPeriodSeries({
        wallet,
        placedOfferings,
        tributes,
        granularity,
        includeSampleBaseline,
      }),
    [wallet, placedOfferings, tributes, granularity, includeSampleBaseline]
  );

  // Pick default focused period (most recent period with activity, or latest period)
  const effectiveActivePoint: WalletPeriodPoint | null = useMemo(() => {
    if (series.points.length === 0) return null;
    if (activeKey) {
      const matched = series.points.find((p) => p.key === activeKey);
      if (matched) return matched;
    }
    const reversed = [...series.points].reverse();
    return (
      reversed.find(
        (p) => p.meritEarnedPeriod > 0 || p.incenseCountPeriod > 0
      ) || series.points[series.points.length - 1]
    );
  }, [series.points, activeKey]);

  const svgHeight = compact ? 210 : 275;
  const margin = useMemo(
    () => ({
      top: 18,
      right: compact ? 34 : 44,
      bottom: compact ? 32 : 36,
      left: compact ? 42 : 52,
    }),
    [compact]
  );

  const innerWidth = Math.max(180, chartWidth - margin.left - margin.right);
  const innerHeight = Math.max(100, svgHeight - margin.top - margin.bottom);

  const d3Scales = useMemo(() => {
    const keys = series.points.map((p) => p.key);
    const xOuter = d3
      .scaleBand<string>()
      .domain(keys)
      .range([0, innerWidth])
      .paddingInner(compact ? 0.24 : 0.3)
      .paddingOuter(0.14);

    const xInner = d3
      .scaleBand<'merit' | 'incense'>()
      .domain(['merit', 'incense'])
      .range([0, xOuter.bandwidth()])
      .padding(0.14);

    const meritValues = series.points.map((p) =>
      mode === 'cumulative' ? p.meritEarnedCumulative : p.meritEarnedPeriod
    );
    const incenseValues = series.points.map((p) =>
      mode === 'cumulative' ? p.incenseCountCumulative : p.incenseCountPeriod
    );

    const rawMeritMax = d3.max(meritValues) ?? 0;
    const rawIncenseMax = d3.max(incenseValues) ?? 0;

    const yMerit = d3
      .scaleLinear()
      .domain([0, Math.max(100, rawMeritMax * 1.15)])
      .nice(4)
      .range([innerHeight, 0]);

    const yIncense = d3
      .scaleLinear()
      .domain([0, Math.max(4, Math.ceil(rawIncenseMax * 1.25))])
      .nice(4)
      .range([innerHeight, 0]);

    const yMeritTicks = yMerit.ticks(4);
    const yIncenseTicks = yIncense
      .ticks(4)
      .filter((v) => Number.isInteger(v));

    return {
      xOuter,
      xInner,
      yMerit,
      yIncense,
      yMeritTicks,
      yIncenseTicks: yIncenseTicks.length > 0 ? yIncenseTicks : yIncense.ticks(4),
    };
  }, [series.points, innerWidth, innerHeight, mode, compact]);

  const formatMeritTick = (val: number) => {
    if (val >= 1000) {
      const k = val / 1000;
      return `${Number.isInteger(k) ? k : k.toFixed(1)}k`;
    }
    return String(Math.round(val));
  };

  return (
    <section
      data-testid="wallet-analytics-chart-card"
      aria-label="Biểu đồ lịch sử tích lũy công đức và tần suất thắp hương"
      className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-4 sm:p-6 space-y-4"
    >
      {/* Header & Controls */}
      <div
        className={`flex flex-col ${
          compact ? '' : 'xl:flex-row xl:items-center'
        } justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-4`}
      >
        <div className="space-y-1 min-w-0">
          <h3 className="font-serif-display text-base sm:text-lg font-semibold text-stone-950 dark:text-stone-50 flex items-center gap-2">
            <BarChart3
              className="w-4 h-4 sm:w-5 sm:h-5 text-[#991B1B] dark:text-red-400 shrink-0"
              aria-hidden="true"
            />
            <span>Biểu đồ Tích lũy Công đức &amp; Tần suất Thắp hương</span>
          </h3>
          <p className="text-xs text-stone-600 dark:text-stone-400">
            Thống kê điểm Công đức đã xác nhận và số lượt thắp hương / dâng lễ tại Từ đường &amp; Sổ tưởng niệm ({includeSampleBaseline ? 'đang gộp chuỗi mẫu minh họa nhiều kỳ' : 'dữ liệu thực ghi nhận trong phiên'}).
          </p>
        </div>

        <div
          className={`flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0 ${
            compact ? '' : 'xl:shrink-0'
          }`}
        >
          {/* Granularity Selector: Tháng / Quý / Năm */}
          <div
            role="group"
            aria-label="Chu kỳ thống kê biểu đồ"
            className="inline-flex p-1 rounded-md bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 gap-1"
          >
            {GRANULARITY_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`wallet-chart-granularity-${opt.id}`}
                aria-pressed={granularity === opt.id}
                onClick={() => {
                  setGranularity(opt.id);
                  setActiveKey(null);
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 min-h-[30px] ${
                  granularity === opt.id
                    ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Accumulation Mode Selector: Trong kỳ / Lũy kế */}
          <div
            role="group"
            aria-label="Chế độ tính giá trị biểu đồ"
            className="inline-flex p-1 rounded-md bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 gap-1"
          >
            {MODE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`wallet-chart-mode-${opt.id}`}
                aria-pressed={mode === opt.id}
                onClick={() => setMode(opt.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 min-h-[30px] ${
                  mode === opt.id
                    ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Optional Sample Baseline Switch */}
          <button
            type="button"
            data-testid="wallet-chart-sample-toggle"
            aria-pressed={includeSampleBaseline}
            onClick={() => setIncludeSampleBaseline((v) => !v)}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
              includeSampleBaseline
                ? 'border-amber-700/50 bg-amber-50/80 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                : 'border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800'
            }`}
          >
            {includeSampleBaseline ? 'Đang kèm mẫu nhiều kỳ' : 'Xem kèm mẫu nhiều kỳ'}
          </button>
        </div>
      </div>

      {/* Summary KPI Strip (Tabular Numerals, Zero-Pill) */}
      <div
        className={`grid ${
          compact ? 'grid-cols-2 gap-3' : 'grid-cols-1 sm:grid-cols-3 gap-4'
        } text-xs`}
      >
        <div
          className={`border-b sm:border-b-0 sm:border-r border-stone-200 dark:border-stone-800 pb-2 sm:pb-0 sm:pr-4 ${
            compact ? 'border-b-0 border-r pr-3' : ''
          }`}
        >
          <div className="text-stone-500 dark:text-stone-400">
            Tổng Công đức tích lũy ({granularity === 'month' ? '12 tháng' : granularity === 'quarter' ? '8 quý' : '5 năm'})
          </div>
          <div
            data-testid="wallet-chart-total-merit"
            className="text-base sm:text-lg font-semibold font-mono-tabular text-amber-800 dark:text-amber-300 mt-0.5 flex flex-wrap items-baseline gap-x-1.5"
          >
            <span className="whitespace-nowrap">
              {series.totalMeritEarned.toLocaleString('vi-VN')} điểm
            </span>
            {series.totalVndTopup > 0 && (
              <span className="text-xs font-normal text-stone-500 dark:text-stone-400 whitespace-nowrap">
                / {series.totalVndTopup.toLocaleString('vi-VN')} đ
              </span>
            )}
          </div>
        </div>

        <div
          className={`${
            compact
              ? ''
              : 'border-b sm:border-b-0 sm:border-r border-stone-200 dark:border-stone-800 pb-2 sm:pb-0 sm:pr-4'
          }`}
        >
          <div className="text-stone-500 dark:text-stone-400">
            Tổng tần suất thắp hương &amp; dâng lễ
          </div>
          <div
            data-testid="wallet-chart-total-incense"
            className="text-base sm:text-lg font-semibold font-mono-tabular text-[#991B1B] dark:text-red-400 mt-0.5 whitespace-nowrap"
          >
            {series.totalIncenseActions.toLocaleString('vi-VN')} lượt
          </div>
        </div>

        {!compact && (
          <div>
            <div className="text-stone-500 dark:text-stone-400">
              Giai đoạn sinh hoạt nổi bật nhất
            </div>
            <div
              data-testid="wallet-chart-peak-period"
              className="text-base sm:text-lg font-semibold font-mono-tabular text-stone-950 dark:text-stone-50 mt-0.5"
            >
              {series.peakPeriodLabel}
            </div>
          </div>
        )}
      </div>

      {/* Legend Row (Unboxed inline markers) */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600 dark:text-stone-400">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block w-3 h-3 rounded-xs bg-[#B45309] dark:bg-amber-400"
            />
            <span>
              Tích lũy Công đức (điểm · trục trái)
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block w-3 h-3 rounded-xs bg-[#991B1B] dark:bg-red-400"
            />
            <span>
              Tần suất thắp hương &amp; dâng lễ (lượt · trục phải)
            </span>
          </span>
        </div>

        <span className="text-[11px] font-mono-tabular">
          {mode === 'cumulative' ? 'Đang xem: Giá trị lũy kế' : 'Đang xem: Phát sinh từng kỳ'}
        </span>
      </div>

      {/* Responsive D3 Bar Chart SVG */}
      <div ref={containerRef} className="w-full overflow-hidden">
        <svg
          data-testid="wallet-d3-bar-chart-svg"
          width={chartWidth}
          height={svgHeight}
          viewBox={`0 0 ${chartWidth} ${svgHeight}`}
          role="img"
          aria-label="Biểu đồ cột D3 hiển thị lịch sử tích lũy công đức và tần suất thắp hương"
          className="block w-full h-auto select-none"
        >
          <g transform={`translate(${margin.left},${margin.top})`}>
            {/* Horizontal gridlines + Left Y-Axis ticks (Merit points) */}
            {d3Scales.yMeritTicks.map((tickVal) => {
              const y = d3Scales.yMerit(tickVal);
              return (
                <g key={`ym-${tickVal}`} transform={`translate(0,${y})`}>
                  <line
                    x1={0}
                    x2={innerWidth}
                    stroke="currentColor"
                    strokeDasharray="3 3"
                    className="text-stone-200 dark:text-stone-800"
                  />
                  <text
                    x={-8}
                    y={3}
                    textAnchor="end"
                    className="fill-stone-500 dark:fill-stone-400 text-[10px] font-mono-tabular"
                  >
                    {formatMeritTick(tickVal)}
                  </text>
                </g>
              );
            })}

            {/* Right Y-Axis ticks (Incense frequency) */}
            {d3Scales.yIncenseTicks.map((tickVal) => {
              const y = d3Scales.yIncense(tickVal);
              return (
                <g key={`yi-${tickVal}`} transform={`translate(${innerWidth},${y})`}>
                  <text
                    x={8}
                    y={3}
                    textAnchor="start"
                    className="fill-[#991B1B] dark:fill-red-400 text-[10px] font-mono-tabular"
                  >
                    {tickVal}
                  </text>
                </g>
              );
            })}

            {/* Baseline X-axis */}
            <line
              x1={0}
              x2={innerWidth}
              y1={innerHeight}
              y2={innerHeight}
              stroke="currentColor"
              className="text-stone-300 dark:text-stone-700"
            />

            {/* Period Groups & D3 Band Bars */}
            {series.points.map((pt, idx) => {
              const bandX = d3Scales.xOuter(pt.key) ?? 0;
              const bandWidth = d3Scales.xOuter.bandwidth();
              const barMeritX = d3Scales.xInner('merit') ?? 0;
              const barIncenseX = d3Scales.xInner('incense') ?? 0;
              const subBarWidth = Math.max(4, d3Scales.xInner.bandwidth());

              const meritVal =
                mode === 'cumulative' ? pt.meritEarnedCumulative : pt.meritEarnedPeriod;
              const incenseVal =
                mode === 'cumulative' ? pt.incenseCountCumulative : pt.incenseCountPeriod;

              const meritY = d3Scales.yMerit(meritVal);
              const meritH = Math.max(0, innerHeight - meritY);

              const incenseY = d3Scales.yIncense(incenseVal);
              const incenseH = Math.max(0, innerHeight - incenseY);

              const isSelected = effectiveActivePoint?.key === pt.key;

              // In compact 12-month view, count backward from the latest month so adjacent ticks never touch
              const skipXLabel =
                granularity === 'month' &&
                chartWidth < 540 &&
                (series.points.length - 1 - idx) % 2 === 1;

              return (
                <g
                  key={pt.key}
                  data-testid={`wallet-chart-bar-group-${pt.key}`}
                  transform={`translate(${bandX},0)`}
                  tabIndex={0}
                  role="button"
                  aria-label={`${pt.fullLabel}: ${meritVal} điểm công đức, ${incenseVal} lượt thắp hương`}
                  onMouseEnter={() => setActiveKey(pt.key)}
                  onFocus={() => setActiveKey(pt.key)}
                  onClick={() => setActiveKey(pt.key)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveKey(pt.key);
                    }
                  }}
                  className="cursor-pointer focus:outline-none"
                >
                  {/* Hover / Selection Column Highlight */}
                  <rect
                    x={-3}
                    y={0}
                    width={bandWidth + 6}
                    height={innerHeight}
                    rx={4}
                    className={
                      isSelected
                        ? 'fill-stone-200/60 dark:fill-stone-800/70'
                        : 'fill-transparent hover:fill-stone-100/70 dark:hover:fill-stone-800/40'
                    }
                  />

                  {/* Bar 1: Công đức accumulation */}
                  <rect
                    data-testid={`wallet-bar-merit-${pt.key}`}
                    x={barMeritX}
                    y={meritVal > 0 ? Math.min(meritY, innerHeight - 3) : innerHeight - 1}
                    width={subBarWidth}
                    height={meritVal > 0 ? Math.max(3, meritH) : 1}
                    rx={2}
                    className={`${
                      meritVal > 0
                        ? pt.containsSampleBaseline && mode === 'periodic'
                          ? 'fill-amber-600/80 dark:fill-amber-400/80'
                          : 'fill-[#B45309] dark:fill-amber-400'
                        : 'fill-stone-200 dark:fill-stone-800'
                    } ${reducedMotion ? '' : 'transition-opacity duration-150'}`}
                  />

                  {/* Bar 2: Tần suất thắp hương */}
                  <rect
                    data-testid={`wallet-bar-incense-${pt.key}`}
                    x={barIncenseX}
                    y={incenseVal > 0 ? Math.min(incenseY, innerHeight - 3) : innerHeight - 1}
                    width={subBarWidth}
                    height={incenseVal > 0 ? Math.max(3, incenseH) : 1}
                    rx={2}
                    className={`${
                      incenseVal > 0
                        ? pt.containsSampleBaseline && mode === 'periodic'
                          ? 'fill-[#991B1B]/80 dark:fill-red-400/80'
                          : 'fill-[#991B1B] dark:fill-red-400'
                        : 'fill-stone-200 dark:fill-stone-800'
                    } ${reducedMotion ? '' : 'transition-opacity duration-150'}`}
                  />

                  {/* X-Axis Period Label */}
                  {!skipXLabel && (
                    <text
                      x={bandWidth / 2}
                      y={innerHeight + 16}
                      textAnchor="middle"
                      className={`text-[10px] font-mono-tabular ${
                        isSelected
                          ? 'fill-stone-950 dark:fill-stone-50 font-semibold'
                          : 'fill-stone-500 dark:fill-stone-400'
                      }`}
                    >
                      {pt.label}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Selected Period Inspector Bar */}
      {effectiveActivePoint && (
        <div
          data-testid="wallet-chart-inspector"
          className="border-t border-stone-200 dark:border-stone-800 pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
        >
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold text-stone-950 dark:text-stone-50">
              {effectiveActivePoint.fullLabel}
            </span>
            {effectiveActivePoint.containsSampleBaseline && (
              <>
                <span aria-hidden="true" className="text-stone-400">·</span>
                <span className="text-amber-800 dark:text-amber-300">
                  Có dữ liệu mẫu minh họa
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono-tabular">
            <span className="inline-flex items-center gap-1 text-amber-800 dark:text-amber-300">
              <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                Công đức:{' '}
                <strong>
                  {(mode === 'cumulative'
                    ? effectiveActivePoint.meritEarnedCumulative
                    : effectiveActivePoint.meritEarnedPeriod
                  ).toLocaleString('vi-VN')}{' '}
                  điểm
                </strong>
                {effectiveActivePoint.vndTopupPeriod > 0 && mode === 'periodic'
                  ? ` (+${effectiveActivePoint.vndTopupPeriod.toLocaleString('vi-VN')} đ)`
                  : ''}
              </span>
            </span>

            <span className="inline-flex items-center gap-1 text-[#991B1B] dark:text-red-400">
              <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                Thắp hương &amp; dâng lễ:{' '}
                <strong>
                  {mode === 'cumulative'
                    ? effectiveActivePoint.incenseCountCumulative
                    : effectiveActivePoint.incenseCountPeriod}{' '}
                  lượt
                </strong>{' '}
                <span className="text-stone-500 dark:text-stone-400 font-normal">
                  ({effectiveActivePoint.hallOfferingsCount} Từ đường ·{' '}
                  {effectiveActivePoint.tributesCount} Sổ tri ân)
                </span>
              </span>
            </span>
          </div>
        </div>
      )}
    </section>
  );
};
