import { ChevronDown, Filter, Search, X } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import {
  AUDIT_ENTITY_TYPE_OPTIONS,
  validateEntityIdInput,
} from '@/modules/audit/domain/audit.rules';
import type { AuditFilters } from '@/modules/audit/domain/audit.types';
import { Button } from '@/shared/ui/Button';

export interface AuditFiltersBarProps {
  filters: AuditFilters;
  quickSearch: string;
  onQuickSearchChange: (value: string) => void;
  onApply: (nextFilters: AuditFilters) => void;
  onReset: () => void;
}

const SELECT_CLASSES =
  'w-auto min-w-fit appearance-none rounded border border-hairline-strong bg-surface py-1.5 pl-2.5 pr-8 text-xs text-ink transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-accent/35 disabled:cursor-not-allowed disabled:border-hairline disabled:bg-surface-subtle disabled:text-ink-muted';

export function AuditFiltersBar({
  filters,
  quickSearch,
  onQuickSearchChange,
  onApply,
  onReset,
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
    onQuickSearchChange('');
    onReset();
  };

  const canReset = Boolean(
    entityType.trim() ||
      entityId.trim() ||
      filters.entityType ||
      filters.entityId ||
      quickSearch.trim(),
  );

  return (
    <form
      onSubmit={handleSubmit}
      className="border-b border-hairline bg-surface px-4 py-3"
      noValidate
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative w-64 max-w-full">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-subtle"
            aria-hidden="true"
          />
          <input
            type="search"
            value={quickSearch}
            onChange={(event) => onQuickSearchChange(event.target.value)}
            placeholder="Filtrar por responsable o acción..."
            aria-label="Filtrar por responsable o acción"
            className="w-full rounded border border-hairline-strong bg-surface py-1.5 pl-8 pr-2.5 text-xs text-ink placeholder:text-ink-subtle transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-accent/35"
          />
        </div>

        <div className="relative inline-flex items-center">
          <select
            id="audit-entity-type"
            aria-label="Tipo de registro"
            value={entityType}
            onChange={(event) => setEntityType(event.target.value)}
            className={SELECT_CLASSES}
          >
            <option value="">Todos los registros</option>
            {AUDIT_ENTITY_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-ink-subtle"
            aria-hidden="true"
          />
        </div>

        <input
          id="audit-entity-id"
          type="text"
          inputMode="numeric"
          value={entityId}
          onChange={(event) => {
            setEntityId(event.target.value);
            if (entityIdError) setEntityIdError(null);
          }}
          placeholder="N.º de registro"
          aria-label="N.º de registro"
          aria-invalid={Boolean(entityIdError)}
          aria-describedby={entityIdError ? 'audit-entity-id-error' : undefined}
          className={`w-32 rounded border bg-surface px-2.5 py-1.5 font-mono text-xs tabular-nums text-ink placeholder:font-sans placeholder:text-ink-subtle transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:border-hairline disabled:bg-surface-subtle disabled:text-ink-muted ${
            entityIdError
              ? 'border-status-danger-border focus:border-status-danger-fg focus:ring-status-danger-fg/25'
              : 'border-hairline-strong focus:border-brand focus:ring-brand-accent/35'
          }`}
        />

        <div className="ml-auto flex items-center gap-2">
          <Button type="submit" variant="secondary" size="sm">
            <Filter className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Aplicar</span>
          </Button>
          {canReset && (
            <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Limpiar</span>
            </Button>
          )}
        </div>
      </div>

      {entityIdError && (
        <p id="audit-entity-id-error" role="alert" className="mt-2 text-xs text-status-danger-fg">
          {entityIdError}
        </p>
      )}
    </form>
  );
}
