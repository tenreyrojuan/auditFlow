import { RotateCcw } from 'lucide-react';
import type { UserRole } from '@/modules/auth/domain/auth.types';
import {
  ANOMALY_SEVERITY_LABELS,
  ANOMALY_SEVERITY_ORDER,
  ANOMALY_STATUS_LABELS,
  ANOMALY_STATUS_ORDER,
  getReconciliationRoleScope,
} from '@/modules/reconciliation/domain/reconciliation.rules';
import type { AnomalyFilters } from '@/modules/reconciliation/domain/reconciliation.types';
import { Button } from '@/shared/ui/Button';

export interface ReconciliationToolbarProps {
  userRole?: UserRole;
  filters: AnomalyFilters;
  onFiltersChange: (nextFilters: AnomalyFilters) => void;
  onResetFilters: () => void;
}

const SELECT_CLASSES =
  'rounded border border-hairline-strong bg-surface px-2.5 py-1.5 text-xs text-ink transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-accent/35 disabled:cursor-not-allowed disabled:border-hairline disabled:bg-surface-subtle disabled:text-ink-muted';

export function ReconciliationToolbar({
  userRole,
  filters,
  onFiltersChange,
  onResetFilters,
}: ReconciliationToolbarProps) {
  const hasActiveFilters = Boolean(filters.status || filters.severity);
  const roleScope = userRole ? getReconciliationRoleScope(userRole) : null;

  return (
    <div className="space-y-3">
      {roleScope && (
        <div className="flex flex-col gap-2 border-b border-hairline md:flex-row md:items-end md:justify-between">
          <div
            role="tablist"
            aria-label="Vistas rápidas de conciliación"
            className="-mb-px flex items-center gap-5"
          >
            {roleScope.tabs.map((tab) => {
              const isActive =
                tab.statusFilter === undefined
                  ? filters.status === undefined
                  : filters.status === tab.statusFilter;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onFiltersChange({ ...filters, status: tab.statusFilter })}
                  className={`whitespace-nowrap border-b-2 pb-2.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/35 ${
                    isActive
                      ? 'border-brand font-semibold text-ink'
                      : 'border-transparent font-medium text-ink-muted hover:border-hairline-strong hover:text-ink'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          {roleScope.scopeNote && (
            <p className="pb-2 text-xs text-ink-muted">{roleScope.scopeNote}</p>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs font-medium text-ink-muted">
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
            <option value="">Todos los estados</option>
            {ANOMALY_STATUS_ORDER.map((status) => (
              <option key={status} value={status}>
                {ANOMALY_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-2 text-xs font-medium text-ink-muted">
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
            <option value="">Todas las severidades</option>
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
