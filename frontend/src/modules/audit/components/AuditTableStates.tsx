import { AlertTriangle, FileSearch, RefreshCw, ShieldAlert } from 'lucide-react';
import { Button } from '@/shared/ui/Button';

const SKELETON_ROWS = [0, 1, 2, 3, 4] as const;

export function AuditTableLoading() {
  return (
    <div
      className="divide-y divide-hairline p-4"
      role="status"
      aria-label="Cargando registros de auditoría"
    >
      {SKELETON_ROWS.map((rowIndex) => (
        <div key={rowIndex} className="grid grid-cols-6 gap-4 py-3">
          <div className="h-4 animate-pulse rounded bg-surface-subtle" />
          <div className="h-4 animate-pulse rounded bg-surface-subtle" />
          <div className="h-4 animate-pulse rounded bg-surface-subtle" />
          <div className="h-4 animate-pulse rounded bg-surface-subtle" />
          <div className="h-4 animate-pulse rounded bg-surface-subtle" />
          <div className="ml-auto h-4 w-20 animate-pulse rounded bg-surface-subtle" />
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
      <div className="flex h-10 w-10 items-center justify-center rounded-md border border-status-danger-border bg-status-danger-bg text-status-danger-fg">
        {isForbidden ? (
          <ShieldAlert className="h-5 w-5" aria-hidden="true" />
        ) : (
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        )}
      </div>
      <div className="max-w-md space-y-1">
        <p className="text-sm font-semibold text-ink">{title ?? 'Error al cargar auditoría'}</p>
        <p className="text-xs text-ink-muted">
          {detail ?? 'No se pudo consultar el registro inmutable de auditoría.'}
        </p>
      </div>
      <Button variant="secondary" size="sm" onClick={onRetry}>
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Reintentar</span>
      </Button>
    </div>
  );
}

export function AuditTableEmpty({ hasActiveFilters }: { hasActiveFilters: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2.5 px-6 py-12 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-md border border-hairline bg-surface-subtle text-ink-subtle">
        <FileSearch className="h-5 w-5" aria-hidden="true" />
      </div>
      <p className="text-sm font-medium text-ink">Sin eventos de auditoría</p>
      <p className="max-w-sm text-xs text-ink-muted">
        {hasActiveFilters
          ? 'No se encontraron eventos que coincidan con los filtros aplicados.'
          : 'Todavía no se registraron eventos auditables en este espacio de trabajo.'}
      </p>
    </div>
  );
}
