import { AlertCircle, CheckCircle2, Filter, Loader2, Play, RotateCcw, Scale, X } from 'lucide-react';
import {
  ANOMALY_SEVERITY_LABELS,
  ANOMALY_SEVERITY_ORDER,
  ANOMALY_STATUS_LABELS,
  ANOMALY_STATUS_ORDER,
  formatUtcToBaDateTime,
} from '@/modules/reconciliation/domain/reconciliation.rules';
import type {
  AnomalyFilters,
  ReconciliationRunResponse,
} from '@/modules/reconciliation/domain/reconciliation.types';
import type { ApiError } from '@/shared/types/problemDetail';
import { Button } from '@/shared/ui/Button';

export interface ReconciliationToolbarProps {
  filters: AnomalyFilters;
  isRunning: boolean;
  lastRun: ReconciliationRunResponse | null;
  runError: ApiError | null;
  onRunReconciliation: () => void;
  onDismissRunFeedback: () => void;
  onFiltersChange: (nextFilters: AnomalyFilters) => void;
  onResetFilters: () => void;
}

const SELECT_CLASSES =
  'rounded-md border border-hairline-strong bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-accent/30';

export function ReconciliationToolbar({
  filters,
  isRunning,
  lastRun,
  runError,
  onRunReconciliation,
  onDismissRunFeedback,
  onFiltersChange,
  onResetFilters,
}: ReconciliationToolbarProps) {
  const hasActiveFilters = Boolean(filters.status || filters.severity);

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <Scale className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-ink">
              Conciliación y Anomalías
            </h1>
            <p className="text-xs text-ink-muted">
              Motor de detección contable y seguimiento del ciclo de vida de desvíos.
            </p>
          </div>
        </div>

        <Button
          variant="primary"
          size="md"
          disabled={isRunning}
          onClick={onRunReconciliation}
        >
          {isRunning ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Play className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{isRunning ? 'Ejecutando conciliación...' : 'Ejecutar conciliación'}</span>
        </Button>
      </div>

      {lastRun && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-md border border-status-ok-border bg-status-ok-bg px-3.5 py-2.5 text-xs text-status-ok-fg"
        >
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="font-medium">Conciliación finalizada:</span>
            <span>
              <strong className="font-mono tabular-nums">{lastRun.newAnomaliesCreated}</strong>{' '}
              nuevas anomalías (<span className="font-mono tabular-nums">{lastRun.totalFindings}</span>{' '}
              hallazgos totales,{' '}
              <span className="font-mono tabular-nums">{lastRun.skippedExisting}</span> ya
              registradas) ·{' '}
              <span className="font-mono tabular-nums">
                {formatUtcToBaDateTime(lastRun.executedAt)}
              </span>
            </span>
          </div>
          <button
            type="button"
            onClick={onDismissRunFeedback}
            aria-label="Cerrar resumen de ejecución"
            className="rounded-md p-1 transition-colors hover:bg-status-ok-border/40"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {runError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-md border border-status-danger-border bg-status-danger-bg px-3.5 py-2.5 text-xs text-status-danger-fg"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              <strong>{runError.title}:</strong> {runError.detail}
            </span>
          </div>
          <button
            type="button"
            onClick={onDismissRunFeedback}
            aria-label="Cerrar error de ejecución"
            className="rounded-md p-1 transition-colors hover:bg-status-danger-border/40"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-md border border-hairline bg-surface px-3.5 py-2.5">
        <div className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
          <Filter className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Filtros</span>
        </div>

        <label className="flex items-center gap-2 text-xs text-ink-muted">
          <span>Estado</span>
          <select
            aria-label="Filtrar por estado"
            value={filters.status ?? ''}
            onChange={(event) => {
              const status = ANOMALY_STATUS_ORDER.find((item) => item === event.target.value);
              onFiltersChange({ ...filters, status });
            }}
            className={SELECT_CLASSES}
          >
            <option value="">Todos</option>
            {ANOMALY_STATUS_ORDER.map((status) => (
              <option key={status} value={status}>
                {ANOMALY_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-2 text-xs text-ink-muted">
          <span>Severidad</span>
          <select
            aria-label="Filtrar por severidad"
            value={filters.severity ?? ''}
            onChange={(event) => {
              const severity = ANOMALY_SEVERITY_ORDER.find((item) => item === event.target.value);
              onFiltersChange({ ...filters, severity });
            }}
            className={SELECT_CLASSES}
          >
            <option value="">Todas</option>
            {ANOMALY_SEVERITY_ORDER.map((severity) => (
              <option key={severity} value={severity}>
                {ANOMALY_SEVERITY_LABELS[severity]}
              </option>
            ))}
          </select>
        </label>

        <Button
          variant="ghost"
          size="sm"
          disabled={!hasActiveFilters}
          onClick={onResetFilters}
          className="ml-auto"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Limpiar filtros</span>
        </Button>
      </div>
    </div>
  );
}
