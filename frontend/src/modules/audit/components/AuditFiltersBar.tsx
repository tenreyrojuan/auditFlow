import { Filter, Lock, RefreshCw, RotateCcw, ShieldCheck } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import {
  AUDIT_ENTITY_TYPE_OPTIONS,
  validateEntityIdInput,
} from '@/modules/audit/domain/audit.rules';
import type { AuditFilters } from '@/modules/audit/domain/audit.types';
import { Button } from '@/shared/ui/Button';

export interface AuditFiltersBarProps {
  filters: AuditFilters;
  isFetching: boolean;
  onApply: (nextFilters: AuditFilters) => void;
  onReset: () => void;
  onRefresh: () => void;
}

export function AuditFiltersBar({
  filters,
  isFetching,
  onApply,
  onReset,
  onRefresh,
}: AuditFiltersBarProps) {
  const [entityType, setEntityType] = useState(filters.entityType);
  const [entityId, setEntityId] = useState(filters.entityId);
  const [entityIdError, setEntityIdError] = useState<string | null>(null);

  useEffect(() => {
    setEntityType(filters.entityType);
    setEntityId(filters.entityId);
    setEntityIdError(null);
  }, [filters]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationError = validateEntityIdInput(entityId);
    if (validationError) {
      setEntityIdError(validationError);
      return;
    }
    setEntityIdError(null);
    onApply({ entityType: entityType.trim(), entityId: entityId.trim() });
  };

  const handleReset = () => {
    setEntityType('');
    setEntityId('');
    setEntityIdError(null);
    onReset();
  };

  const canReset = Boolean(entityType.trim() || entityId.trim() || filters.entityType || filters.entityId);

  return (
    <section className="rounded-md border border-hairline bg-surface p-4 sm:p-5">
      <div className="flex flex-col gap-3 border-b border-hairline pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-brand" aria-hidden="true" />
            <h1 className="text-lg font-semibold tracking-tight text-ink">Registro de auditoría</h1>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-hairline-strong bg-surface-subtle px-2 py-0.5 text-xs font-medium text-ink-muted">
              <Lock className="h-3 w-3 text-brand" aria-hidden="true" />
              Registro inmutable
            </span>
          </div>
          <p className="text-xs text-ink-muted">
            Bitácora contable de solo lectura con trazabilidad completa de transiciones y acciones críticas.
          </p>
        </div>

        <Button variant="secondary" size="sm" onClick={onRefresh} disabled={isFetching}>
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Refrescar</span>
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end" noValidate>
        <div className="sm:col-span-5">
          <label htmlFor="audit-entity-type" className="mb-1 block text-xs font-medium text-ink-muted">
            Tipo de entidad
          </label>
          <input
            id="audit-entity-type"
            type="text"
            list="audit-entity-type-options"
            value={entityType}
            onChange={(e) => setEntityType(e.target.value)}
            placeholder="Todos los tipos (ej. RECONCILIATION_RESULT)"
            className="w-full rounded-md border border-hairline-strong bg-surface px-3 py-1.5 font-mono text-xs text-ink placeholder:font-sans placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-accent/25"
          />
          <datalist id="audit-entity-type-options">
            {AUDIT_ENTITY_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </datalist>
        </div>

        <div className="sm:col-span-3">
          <label htmlFor="audit-entity-id" className="mb-1 block text-xs font-medium text-ink-muted">
            ID de entidad
          </label>
          <input
            id="audit-entity-id"
            type="text"
            inputMode="numeric"
            value={entityId}
            onChange={(e) => {
              setEntityId(e.target.value);
              if (entityIdError) setEntityIdError(null);
            }}
            placeholder="Ej. 1042"
            aria-invalid={Boolean(entityIdError)}
            className={`w-full rounded-md border bg-surface px-3 py-1.5 font-mono text-xs tabular-nums text-ink placeholder:font-sans placeholder:text-ink-subtle focus:outline-none focus:ring-2 ${
              entityIdError
                ? 'border-status-danger-border focus:border-status-danger-fg focus:ring-status-danger-fg/20'
                : 'border-hairline-strong focus:border-brand focus:ring-brand-accent/25'
            }`}
          />
        </div>

        <div className="flex items-center gap-2 sm:col-span-4 sm:justify-end">
          <Button type="submit" variant="primary" size="sm">
            <Filter className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Aplicar</span>
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={handleReset} disabled={!canReset}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Limpiar</span>
          </Button>
        </div>

        {entityIdError && (
          <p role="alert" className="text-xs text-status-danger-fg sm:col-span-12">{entityIdError}</p>
        )}
      </form>
    </section>
  );
}
