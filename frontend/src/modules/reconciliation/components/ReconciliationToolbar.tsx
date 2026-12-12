import { ChevronDown, Search, X } from 'lucide-react';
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
}

export interface ReconciliationFiltersBarProps {
  filters: AnomalyFilters;
  searchQuery: string;
  minAmount: string;
  onFiltersChange: (nextFilters: AnomalyFilters) => void;
  onSearchQueryChange: (value: string) => void;
  onMinAmountChange: (value: string) => void;
  onResetFilters: () => void;
}

const SELECT_CLASSES =
  'w-auto min-w-fit appearance-none rounded border border-hairline-strong bg-surface py-1.5 pl-2.5 pr-8 text-xs text-ink transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-accent/35 disabled:cursor-not-allowed disabled:border-hairline disabled:bg-surface-subtle disabled:text-ink-muted';

export function ReconciliationToolbar({
  userRole,
  filters,
  onFiltersChange,
}: ReconciliationToolbarProps) {
  const roleScope = userRole ? getReconciliationRoleScope(userRole) : null;

  if (!roleScope) {
    return null;
  }

  return (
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
  );
}

export function ReconciliationFiltersBar({
  filters,
  searchQuery,
  minAmount,
  onFiltersChange,
  onSearchQueryChange,
  onMinAmountChange,
  onResetFilters,
}: ReconciliationFiltersBarProps) {
  const hasActiveFilters = Boolean(
    filters.status || filters.severity || searchQuery.trim() || minAmount.trim(),
  );

  return (
    <div className="flex flex-wrap items-center gap-2.5 border-b border-hairline bg-surface px-4 py-3">
      <div className="relative w-64 max-w-full">
        <Search
          className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-subtle"
          aria-hidden="true"
        />
        <input
          type="search"
          value={searchQuery}
          onChange={(event) => onSearchQueryChange(event.target.value)}
          placeholder="Filtrar por CUIT o descripción..."
          aria-label="Filtrar por CUIT o descripción"
          className="w-full rounded border border-hairline-strong bg-surface py-1.5 pl-8 pr-2.5 text-xs text-ink placeholder:text-ink-subtle transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-accent/35"
        />
      </div>

      <div className="relative inline-flex items-center">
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
        <ChevronDown
          className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-ink-subtle"
          aria-hidden="true"
        />
      </div>

      <div className="relative inline-flex items-center">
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
        <ChevronDown
          className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-ink-subtle"
          aria-hidden="true"
        />
      </div>

      <input
        type="text"
        inputMode="decimal"
        value={minAmount}
        onChange={(event) => onMinAmountChange(event.target.value)}
        placeholder="Importe mín."
        aria-label="Filtrar por importe mínimo"
        className="w-36 rounded border border-hairline-strong bg-surface px-2.5 py-1.5 text-right font-mono text-xs tabular-nums text-ink placeholder:font-sans placeholder:text-ink-subtle transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-accent/35"
      />

      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={onResetFilters} className="ml-auto">
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Limpiar</span>
        </Button>
      )}
    </div>
  );
}
