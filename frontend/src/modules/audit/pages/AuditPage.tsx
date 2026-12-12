import { Lock, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { AuditFiltersBar } from '@/modules/audit/components/AuditFiltersBar';
import { AuditLogsTable } from '@/modules/audit/components/AuditLogsTable';
import { DEFAULT_AUDIT_PAGE_SIZE, parseEntityIdFilter } from '@/modules/audit/domain/audit.rules';
import type { AuditFilters, AuditLogEntry } from '@/modules/audit/domain/audit.types';
import { useAuditLogs } from '@/modules/audit/hooks/useAuditLogs';
import { Button } from '@/shared/ui/Button';
import { PageHeader } from '@/shared/ui/PageHeader';
import { TablePagination } from '@/shared/ui/TablePagination';

const INITIAL_FILTERS: AuditFilters = { entityType: '', entityId: '' };

export function AuditPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [filters, setFilters] = useState<AuditFilters>(INITIAL_FILTERS);
  const [quickSearch, setQuickSearch] = useState('');
  const [page, setPage] = useState(0);

  const auditQuery = useAuditLogs({
    tenantId: user?.tenantId ?? '',
    entityType: filters.entityType || undefined,
    entityId: parseEntityIdFilter(filters.entityId),
    page,
    size: DEFAULT_AUDIT_PAGE_SIZE,
  });

  const updateFilters = (nextFilters: AuditFilters) => {
    setFilters(nextFilters);
    setPage(0);
  };

  const handleResetAllFilters = () => {
    setFilters(INITIAL_FILTERS);
    setQuickSearch('');
    setPage(0);
  };

  const handleInspectEvent = (entry: AuditLogEntry) => {
    navigate(`/audit/${entry.id}`, { state: { event: entry } });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Registro de auditoría"
        meta={
          <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted">
            <Lock className="h-3.5 w-3.5 text-brand-accent" aria-hidden="true" />
            <span>Solo lectura</span>
          </span>
        }
        subtitle="Bitácora contable inmutable con trazabilidad completa de movimientos, cambios de estado y cierres."
        actions={
          <Button
            variant="primary"
            size="md"
            onClick={auditQuery.refetch}
            disabled={auditQuery.isFetching}
          >
            <RefreshCw
              className={`h-4 w-4 ${auditQuery.isFetching ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Actualizar registro</span>
          </Button>
        }
      />

      <section className="overflow-hidden rounded-md border border-hairline bg-surface">
        <AuditFiltersBar
          filters={filters}
          quickSearch={quickSearch}
          onQuickSearchChange={setQuickSearch}
          onApply={updateFilters}
          onReset={handleResetAllFilters}
        />
        <AuditLogsTable
          entries={auditQuery.entries}
          totalPages={auditQuery.pageMeta.totalPages}
          quickSearch={quickSearch}
          hasActiveFilters={Boolean(filters.entityType || filters.entityId || quickSearch.trim())}
          isLoading={auditQuery.isLoading}
          isFetching={auditQuery.isFetching}
          isError={auditQuery.isError}
          isForbidden={auditQuery.isForbidden}
          errorTitle={auditQuery.errorTitle}
          errorDetail={auditQuery.errorDetail}
          onInspect={handleInspectEvent}
          onRetry={auditQuery.refetch}
          onResetFilters={handleResetAllFilters}
        />
        {!auditQuery.isError && !auditQuery.isLoading && (
          <TablePagination
            page={auditQuery.pageMeta.page}
            pageSize={auditQuery.pageMeta.size}
            totalPages={auditQuery.pageMeta.totalPages}
            totalElements={auditQuery.pageMeta.totalElements}
            isFirst={auditQuery.pageMeta.first}
            isLast={auditQuery.pageMeta.last}
            isFetching={auditQuery.isFetching}
            itemLabel="eventos"
            onPageChange={setPage}
          />
        )}
      </section>
    </div>
  );
}
