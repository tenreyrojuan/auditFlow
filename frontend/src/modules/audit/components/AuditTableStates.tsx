import { AlertTriangle, FileSearch, RefreshCw, RotateCcw, ShieldAlert } from 'lucide-react';
import { Button } from '@/shared/ui/Button';

const SKELETON_ROWS = [0, 1, 2, 3, 4] as const;

export function AuditTableLoading() {
  return (
    <div
      className="divide-y divide-hairline px-4 py-2"
      role="status"
      aria-busy="true"
      aria-label="Cargando registros de auditoría"
    >
      <span className="sr-only">Cargando registros de auditoría...</span>
      {SKELETON_ROWS.map((rowIndex) => (
        <div key={rowIndex} className="grid grid-cols-[1fr_1fr_1fr_1fr_1.4fr_24px] items-center gap-4 py-2.5">
          <div className="h-3.5 w-28 animate-pulse rounded bg-hairline/70" />
          <div className="h-3.5 w-28 animate-pulse rounded bg-hairline/70" />
          <div className="h-3.5 w-24 animate-pulse rounded bg-hairline/70" />
          <div className="h-3.5 w-32 animate-pulse rounded bg-hairline/70" />
          <div className="h-3.5 w-36 animate-pulse rounded bg-hairline/70" />
          <div className="ml-auto h-3.5 w-3.5 animate-pulse rounded bg-hairline/70" />
        </div>
      ))}
    </div>
  );
}

interface AuditTableErrorProps {
  isForbidden: boolean;
  title: string | null;
  detail: string | null;
  onRetry: () => void;
}

export function AuditTableError({ isForbidden, title, detail, onRetry }: AuditTableErrorProps) {
  return (
    <div role="alert" className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
      <div
        className={`flex h-9 w-9 items-center justify-center rounded border ${
          isForbidden
            ? 'border-status-warn-border bg-status-warn-bg text-status-warn-fg'
            : 'border-status-danger-border bg-status-danger-bg text-status-danger-fg'
        }`}
      >
        {isForbidden ? (
          <ShieldAlert className="h-4.5 w-4.5" aria-hidden="true" />
        ) : (
          <AlertTriangle className="h-4.5 w-4.5" aria-hidden="true" />
        )}
      </div>
      <div className="max-w-md space-y-1">
        <p className="text-sm font-semibold text-ink">
          {title ?? (isForbidden ? 'Acceso restringido' : 'Error al cargar auditoría')}
        </p>
        <p className="text-xs text-ink-muted">
          {detail ?? 'No se pudo consultar el registro inmutable de auditoría.'}
        </p>
      </div>
      {!isForbidden && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reintentar</span>
        </Button>
      )}
    </div>
  );
}

interface AuditTableEmptyProps {
  hasActiveFilters: boolean;
  onResetFilters?: () => void;
}

export function AuditTableEmpty({ hasActiveFilters, onResetFilters }: AuditTableEmptyProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
      <div className="flex h-9 w-9 items-center justify-center rounded border border-hairline bg-surface-subtle text-ink-subtle">
        <FileSearch className="h-4.5 w-4.5" aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium text-ink">
          {hasActiveFilters ? 'Sin coincidencias para los filtros' : 'Sin eventos de auditoría'}
        </p>
        <p className="max-w-sm text-xs text-ink-muted">
          {hasActiveFilters
            ? 'No se encontraron eventos que coincidan con el tipo o número de registro buscados.'
            : 'Todavía no se registraron eventos auditables en este espacio de trabajo.'}
        </p>
      </div>
      {hasActiveFilters && onResetFilters && (
        <Button variant="secondary" size="sm" onClick={onResetFilters}>
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Limpiar filtros</span>
        </Button>
      )}
    </div>
  );
}
