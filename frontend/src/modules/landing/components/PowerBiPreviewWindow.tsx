import { BarChart3, Pause, Play, TrendingDown, TrendingUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PowerBiComparisonChart } from '@/modules/landing/components/PowerBiComparisonChart';
import { SeverityBreakdownBars } from '@/modules/landing/components/SeverityBreakdownBars';
import {
  POWER_BI_AUTO_ROTATE_MS,
  POWER_BI_VIEW_ORDER,
  POWER_BI_VIEWS,
  type PowerBiViewId,
} from '@/modules/landing/domain/analyticsPreview';

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function PowerBiPreviewWindow() {
  const [activeViewId, setActiveViewId] = useState<PowerBiViewId>('monthly');
  const [isAutoRotating, setIsAutoRotating] = useState<boolean>(() => !prefersReducedMotion());
  const [isPointerPaused, setIsPointerPaused] = useState(false);

  const shouldRotate = isAutoRotating && !isPointerPaused;

  useEffect(() => {
    if (!shouldRotate) {
      return;
    }

    const timerId = window.setInterval(() => {
      setActiveViewId((currentId) => {
        const currentIndex = POWER_BI_VIEW_ORDER.indexOf(currentId);
        const nextIndex = (currentIndex + 1) % POWER_BI_VIEW_ORDER.length;
        return POWER_BI_VIEW_ORDER[nextIndex] ?? 'monthly';
      });
    }, POWER_BI_AUTO_ROTATE_MS);

    return () => window.clearInterval(timerId);
  }, [shouldRotate]);

  const activeView = POWER_BI_VIEWS[activeViewId];

  const handleSelectView = (viewId: PowerBiViewId) => {
    setActiveViewId(viewId);
    setIsAutoRotating(false);
  };

  const handleToggleAutoRotate = () => {
    setIsAutoRotating((prev) => !prev);
  };

  return (
    <section
      aria-labelledby="pbi-viewer-heading"
      onMouseEnter={() => setIsPointerPaused(true)}
      onMouseLeave={() => setIsPointerPaused(false)}
      className="shadow-pbi-window overflow-hidden rounded-lg border border-hairline-strong bg-surface"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-surface-subtle px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="bg-brand-gradient flex h-7 w-7 shrink-0 items-center justify-center rounded text-white">
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <h2
            id="pbi-viewer-heading"
            className="truncate text-xs font-semibold tracking-tight text-ink sm:text-sm"
          >
            AuditFlow Analytics · Vista Power BI
          </h2>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded border border-status-ok-border bg-status-ok-bg px-2.5 py-0.5 text-xs font-medium text-status-ok-fg">
          <span className="h-1.5 w-1.5 rounded-full bg-status-ok-dot" aria-hidden="true" />
          Sincronizado
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-1 border-b border-hairline bg-surface px-2 sm:px-5">
        <div
          role="tablist"
          aria-label="Vistas del reporte de Power BI"
          className="flex flex-wrap items-center gap-x-0.5 sm:gap-x-1"
        >
          {POWER_BI_VIEW_ORDER.map((viewId) => {
            const view = POWER_BI_VIEWS[viewId];
            const isActive = viewId === activeViewId;
            return (
              <button
                key={viewId}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectView(viewId)}
                className={`relative inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap border-b-2 px-1.5 py-2 text-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-accent/40 sm:min-h-10 sm:px-3 sm:text-sm ${
                  isActive
                    ? 'border-brand font-semibold text-ink'
                    : 'border-transparent font-medium text-ink-muted hover:border-hairline-strong hover:text-ink'
                }`}
              >
                {view.tabLabel}
                {isActive && shouldRotate && (
                  <span
                    key={`${activeViewId}-progress`}
                    aria-hidden="true"
                    className="animate-pbi-progress absolute right-0 -bottom-0.5 left-0 h-0.5 bg-brand-accent"
                  />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleToggleAutoRotate}
          aria-pressed={isAutoRotating}
          aria-label={
            isAutoRotating ? 'Pausar rotación automática' : 'Reanudar rotación automática'
          }
          title={isAutoRotating ? 'Pausar rotación' : 'Reanudar rotación'}
          className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/40 sm:min-h-8 sm:min-w-8"
        >
          {isAutoRotating ? (
            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      <div
        aria-label="Indicadores ejecutivos de conciliación"
        className="grid grid-cols-2 divide-x divide-hairline border-b border-hairline bg-surface sm:grid-cols-3"
      >
        {activeView.kpis.map((kpi, index) => (
          <div
            key={kpi.id}
            className={`px-4 py-3 sm:px-5 sm:py-3.5 ${
              index === 2
                ? 'col-span-2 border-t border-hairline sm:col-span-1 sm:border-t-0'
                : ''
            }`}
          >
            <p className="text-xs font-medium text-ink-muted">{kpi.label}</p>
            <p
              className={`mt-1 text-xl font-bold tracking-tight tabular-nums ${
                kpi.valueTone === 'danger' ? 'text-status-danger-fg' : 'text-ink'
              }`}
            >
              {kpi.value}
            </p>
            <p
              className={`mt-0.5 inline-flex items-center gap-1 text-xs font-medium tabular-nums ${
                kpi.trendTone === 'positive' ? 'text-status-ok-fg' : 'text-ink-muted'
              }`}
            >
              {kpi.trendDirection === 'up' && (
                <TrendingUp className="h-3 w-3 shrink-0" aria-hidden="true" />
              )}
              {kpi.trendDirection === 'down' && (
                <TrendingDown className="h-3 w-3 shrink-0" aria-hidden="true" />
              )}
              <span>{kpi.trendLabel}</span>
            </p>
          </div>
        ))}
      </div>

      <PowerBiComparisonChart
        title={activeView.chartTitle}
        subtitle={activeView.chartSubtitle}
        maxScale={activeView.chartMaxScale}
        yAxisTicks={activeView.yAxisTicks}
        series={activeView.monthlySeries}
      />

      <SeverityBreakdownBars
        totalLabel={activeView.severityTotalLabel}
        items={activeView.severityBreakdown}
      />
    </section>
  );
}
