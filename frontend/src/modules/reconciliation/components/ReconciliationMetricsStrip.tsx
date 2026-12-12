import {
  formatCountAr,
  type ReconciliationLedgerMetrics,
} from '@/modules/reconciliation/domain/reconciliation.rules';

export interface ReconciliationMetricsStripProps {
  metrics: ReconciliationLedgerMetrics;
  isLoading: boolean;
}

export function ReconciliationMetricsStrip({
  metrics,
  isLoading,
}: ReconciliationMetricsStripProps) {
  const showTotalCaption =
    metrics.totalCount !== null && metrics.totalCount > metrics.inViewCount;

  return (
    <section
      aria-label="Resumen de anomalías en vista"
      className="grid grid-cols-2 divide-x divide-hairline overflow-hidden rounded-md border border-hairline bg-surface lg:grid-cols-4 [&>*:nth-child(3)]:border-l-0 lg:[&>*:nth-child(3)]:border-l [&>*:nth-child(n+3)]:border-t [&>*:nth-child(n+3)]:border-hairline lg:[&>*:nth-child(n+3)]:border-t-0"
    >
      <div className="px-4 py-3.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Anomalías en vista
        </p>
        {isLoading ? (
          <div className="mt-2 h-6 w-14 animate-pulse rounded bg-hairline/70" />
        ) : (
          <p className="mt-1 font-mono text-xl font-semibold tracking-tight tabular-nums text-ink">
            {formatCountAr(metrics.inViewCount)}
          </p>
        )}
        <p className="mt-0.5 text-xs text-ink-subtle">
          {!isLoading && showTotalCaption && metrics.totalCount !== null ? (
            <>
              de{' '}
              <span className="font-mono tabular-nums text-ink-muted">
                {formatCountAr(metrics.totalCount)}
              </span>{' '}
              en total
            </>
          ) : (
            'En página actual'
          )}
        </p>
      </div>

      <div className="px-4 py-3.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Prioridad alta
        </p>
        {isLoading ? (
          <div className="mt-2 h-6 w-14 animate-pulse rounded bg-hairline/70" />
        ) : (
          <p
            className={`mt-1 font-mono text-xl font-semibold tracking-tight tabular-nums ${
              metrics.highPriorityCount > 0 ? 'text-status-danger-fg' : 'text-ink'
            }`}
          >
            {formatCountAr(metrics.highPriorityCount)}
          </p>
        )}
        <p className="mt-0.5 text-xs text-ink-subtle">Severidad alta o crítica</p>
      </div>

      <div className="px-4 py-3.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Pendientes de cierre
        </p>
        {isLoading ? (
          <div className="mt-2 h-6 w-14 animate-pulse rounded bg-hairline/70" />
        ) : (
          <p className="mt-1 font-mono text-xl font-semibold tracking-tight tabular-nums text-ink">
            {formatCountAr(metrics.pendingClosureCount)}
          </p>
        )}
        <p className="mt-0.5 text-xs text-ink-subtle">Sin cierre definitivo</p>
      </div>

      <div className="min-w-0 px-4 py-3.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Importe total en observación
        </p>
        {isLoading ? (
          <div className="mt-2 h-6 w-28 animate-pulse rounded bg-hairline/70" />
        ) : (
          <p
            className="mt-1 truncate font-mono text-xl font-semibold tracking-tight tabular-nums text-ink"
            title={metrics.formattedObservedAmount}
          >
            {metrics.formattedObservedAmount}
          </p>
        )}
        <p className="mt-0.5 text-xs text-ink-subtle">Desvíos acumulados en vista</p>
      </div>
    </section>
  );
}
