import { Filter, RotateCcw } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import {
  AUDIT_ENTITY_TYPE_OPTIONS,
  validateEntityIdInput,
} from '@/modules/audit/domain/audit.rules';
import type { AuditFilters } from '@/modules/audit/domain/audit.types';
import { Button } from '@/shared/ui/Button';

export interface AuditFiltersBarProps {
  filters: AuditFilters;
  onApply: (nextFilters: AuditFilters) => void;
  onReset: () => void;
}

export function AuditFiltersBar({ filters, onApply, onReset }: AuditFiltersBarProps) {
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

  const canReset = Boolean(
    entityType.trim() || entityId.trim() || filters.entityType || filters.entityId,
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-2" noValidate>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="w-full sm:w-64">
          <label htmlFor="audit-entity-type" className="mb-1 block text-xs font-medium text-ink-muted">
            Tipo de registro
          </label>
          <select
            id="audit-entity-type"
            value={entityType}
            onChange={(event) => setEntityType(event.target.value)}
            className="w-full rounded border border-hairline-strong bg-surface px-2.5 py-1.5 text-xs text-ink transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-accent/35 disabled:cursor-not-allowed disabled:border-hairline disabled:bg-surface-subtle disabled:text-ink-muted"
          >
            <option value="">Todos los registros</option>
            {AUDIT_ENTITY_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="w-full sm:w-44">
          <label htmlFor="audit-entity-id" className="mb-1 block text-xs font-medium text-ink-muted">
            N.º de registro
          </label>
          <input
            id="audit-entity-id"
            type="text"
            inputMode="numeric"
            value={entityId}
            onChange={(event) => {
              setEntityId(event.target.value);
              if (entityIdError) setEntityIdError(null);
            }}
            placeholder="Ej. 1042"
            aria-invalid={Boolean(entityIdError)}
            aria-describedby={entityIdError ? 'audit-entity-id-error' : undefined}
            className={`w-full rounded border bg-surface px-2.5 py-1.5 font-mono text-xs tabular-nums text-ink placeholder:font-sans placeholder:text-ink-subtle transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:border-hairline disabled:bg-surface-subtle disabled:text-ink-muted ${entityIdError
                ? 'border-status-danger-border focus:border-status-danger-fg focus:ring-status-danger-fg/25'
                : 'border-hairline-strong focus:border-brand focus:ring-brand-accent/35'
              }`}
          />
        </div>

        <div className="flex items-center gap-2 sm:ml-auto">
          <Button type="submit" variant="secondary" size="sm">
            <Filter className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Aplicar</span>
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={handleReset} disabled={!canReset}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Limpiar</span>
          </Button>
        </div>
      </div>

      {entityIdError && (
        <p id="audit-entity-id-error" role="alert" className="text-xs text-status-danger-fg">
          {entityIdError}
        </p>
      )}
    </form>
  );
}
