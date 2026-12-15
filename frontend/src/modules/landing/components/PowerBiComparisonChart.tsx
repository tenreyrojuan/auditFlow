import { useEffect, useState } from 'react';
import type { MonthlyComparisonPoint } from '@/modules/landing/domain/analyticsPreview';

export interface PowerBiComparisonChartProps {
  title: string;
  subtitle: string;
  maxScale: number;
  yAxisTicks: readonly { readonly value: number; readonly label: string }[];
  series: readonly MonthlyComparisonPoint[];
}

const CHART_WIDTH = 520;
const CHART_HEIGHT = 188;
const PLOT_LEFT = 46;
const PLOT_RIGHT = 12;
const PLOT_TOP = 12;
const PLOT_BOTTOM = 28;
const PLOT_WIDTH = CHART_WIDTH - PLOT_LEFT - PLOT_RIGHT;
const PLOT_HEIGHT = CHART_HEIGHT - PLOT_TOP - PLOT_BOTTOM;
const BASELINE_Y = PLOT_TOP + PLOT_HEIGHT;

export function PowerBiComparisonChart({
  title,
  subtitle,
  maxScale,
  yAxisTicks,
  series,
}: PowerBiComparisonChartProps) {
  const [isReady, setIsReady] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      setIsReady(true);
    });
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  const groupWidth = PLOT_WIDTH / series.length;
  const barWidth = 17;
  const barGap = 5;
  const activePoint = hoveredIndex !== null ? series[hoveredIndex] ?? null : null;

  const tooltipAlignClass =
    hoveredIndex === null
      ? ''
      : hoveredIndex === 0
        ? 'left-2'
        : hoveredIndex === series.length - 1
          ? 'right-2'
          : 'left-1/2 -translate-x-1/2';

  return (
    <div className="px-4 pt-4 pb-3 sm:px-5">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold tracking-tight text-ink">{title}</h3>
          <p className="mt-0.5 text-xs text-ink-muted">{subtitle}</p>
        </div>

        <div className="flex items-center gap-4 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-brand" aria-hidden="true" />
            Extracto Bancario
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-brand-accent" aria-hidden="true" />
            Libro Contable
          </span>
        </div>
      </div>

      <div
        className="relative"
        onMouseLeave={() => setHoveredIndex(null)}
      >
        {activePoint && hoveredIndex !== null && (
          <div
            role="status"
            aria-live="polite"
            className={`pointer-events-none absolute top-0 z-10 w-52 rounded-md border border-hairline-strong bg-surface px-3 py-2.5 shadow-md ${tooltipAlignClass}`}
          >
            <div className="flex items-center justify-between gap-2 border-b border-hairline pb-1.5">
              <span className="text-xs font-semibold text-ink">{activePoint.monthFull}</span>
              <span className="text-xs font-semibold tabular-nums text-status-ok-fg">
                {activePoint.coverageFormatted}
              </span>
            </div>
            <dl className="mt-1.5 space-y-1 text-xs">
              <div className="flex items-center justify-between gap-3">
                <dt className="inline-flex items-center gap-1.5 text-ink-muted">
                  <span className="h-2 w-2 rounded-[2px] bg-brand" aria-hidden="true" />
                  Extracto Bancario
                </dt>
                <dd className="font-semibold tabular-nums text-ink">{activePoint.bankFormatted}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="inline-flex items-center gap-1.5 text-ink-muted">
                  <span className="h-2 w-2 rounded-[2px] bg-brand-accent" aria-hidden="true" />
                  Libro Contable
                </dt>
                <dd className="font-semibold tabular-nums text-ink">
                  {activePoint.ledgerFormatted}
                </dd>
              </div>
            </dl>
          </div>
        )}

        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          role="img"
          aria-label={`${title}: comparación de los últimos 6 meses`}
          className="h-auto w-full select-none overflow-visible"
        >
          {yAxisTicks.map((tick) => {
            const y = BASELINE_Y - (tick.value / maxScale) * PLOT_HEIGHT;
            return (
              <g key={tick.value}>
                <line
                  x1={PLOT_LEFT}
                  y1={y}
                  x2={CHART_WIDTH - PLOT_RIGHT}
                  y2={y}
                  stroke="var(--color-hairline)"
                  strokeDasharray={tick.value === 0 ? undefined : '3 3'}
                  strokeWidth={1}
                />
                <text
                  x={PLOT_LEFT - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="var(--color-ink-subtle)"
                  fontSize="11"
                  className="tabular-nums"
                >
                  {tick.label}
                </text>
              </g>
            );
          })}

          {series.map((point, index) => {
            const slotX = PLOT_LEFT + index * groupWidth;
            const centerX = slotX + groupWidth / 2;
            const bankBarX = centerX - barWidth - barGap / 2;
            const ledgerBarX = centerX + barGap / 2;

            const bankHeight = isReady
              ? Math.max(4, (point.bankValue / maxScale) * PLOT_HEIGHT)
              : 0;
            const ledgerHeight = isReady
              ? Math.max(4, (point.ledgerValue / maxScale) * PLOT_HEIGHT)
              : 0;
            const bankY = BASELINE_Y - bankHeight;
            const ledgerY = BASELINE_Y - ledgerHeight;
            const isHovered = hoveredIndex === index;

            return (
              <g
                key={point.monthShort}
                tabIndex={0}
                role="button"
                aria-label={`${point.monthFull}: Extracto Bancario ${point.bankFormatted}, Libro Contable ${point.ledgerFormatted}, conciliación ${point.coverageFormatted}`}
                className="cursor-pointer outline-none"
                onMouseEnter={() => setHoveredIndex(index)}
                onFocus={() => setHoveredIndex(index)}
                onBlur={() => setHoveredIndex(null)}
                onClick={() => setHoveredIndex(isHovered ? null : index)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    setHoveredIndex(isHovered ? null : index);
                  }
                }}
              >
                <rect
                  x={slotX + 4}
                  y={PLOT_TOP}
                  width={groupWidth - 8}
                  height={PLOT_HEIGHT}
                  rx={4}
                  fill="var(--color-brand-soft)"
                  opacity={isHovered ? 0.55 : 0}
                  className="transition-opacity duration-150"
                />

                <rect
                  x={bankBarX}
                  y={bankY}
                  width={barWidth}
                  height={bankHeight}
                  rx={3}
                  fill="var(--color-brand)"
                  style={{
                    y: `${bankY}px`,
                    height: `${bankHeight}px`,
                    transition: `y 520ms cubic-bezier(0.22, 1, 0.36, 1) ${index * 30}ms, height 520ms cubic-bezier(0.22, 1, 0.36, 1) ${index * 30}ms`,
                  }}
                />

                <rect
                  x={ledgerBarX}
                  y={ledgerY}
                  width={barWidth}
                  height={ledgerHeight}
                  rx={3}
                  fill="var(--color-brand-accent)"
                  style={{
                    y: `${ledgerY}px`,
                    height: `${ledgerHeight}px`,
                    transition: `y 520ms cubic-bezier(0.22, 1, 0.36, 1) ${index * 30 + 35}ms, height 520ms cubic-bezier(0.22, 1, 0.36, 1) ${index * 30 + 35}ms`,
                  }}
                />

                <text
                  x={centerX}
                  y={CHART_HEIGHT - 8}
                  textAnchor="middle"
                  fill={isHovered ? 'var(--color-ink)' : 'var(--color-ink-muted)'}
                  fontSize="11.5"
                  fontWeight={isHovered ? 600 : 500}
                >
                  {point.monthShort}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
