import { useState } from 'react';
import { useAuth } from '@/app/providers/AuthContext';
import { AuditEventDrawer } from '@/modules/audit/components/AuditEventDrawer';
import { AuditFiltersBar } from '@/modules/audit/components/AuditFiltersBar';
import { AuditLogsTable } from '@/modules/audit/components/AuditLogsTable';
import { DEFAULT_AUDIT_PAGE_SIZE, parseEntityIdFilter } from '@/modules/audit/domain/audit.rules';
import type { AuditFilters, AuditLogEntry } from '@/modules/audit/domain/audit.types';
import { useAuditLogs } from '@/modules/audit/hooks/useAuditLogs';
import { TablePagination } from '@/shared/ui/TablePagination';

const INITIAL_FILTERS: AuditFilters = { entityType: '', entityId: '' };

export function AuditPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState<AuditFilters>(INITIAL_FILTERS);
  const [page, setPage] = useState(0);
  const [selectedEvent, setSelectedEvent] = useState<AuditLogEntry | null>(null);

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
    setSelectedEvent(null);
  };

  return (
    <div className="space-y-4">
      <AuditFiltersBar
        filters={filters}
        isFetching={auditQuery.isFetching}
        onApply={updateFilters}
        onReset={() => updateFilters(INITIAL_FILTERS)}
        onRefresh={auditQuery.refetch}
      />
      <section className="overflow-hidden rounded-md border border-hairline bg-surface">
        <AuditLogsTable
          entries={auditQuery.entries}
          totalPages={auditQuery.pageMeta.totalPages}
          selectedEventId={selectedEvent?.id ?? null}
          hasActiveFilters={Boolean(filters.entityType || filters.entityId)}
          isLoading={auditQuery.isLoading}
          isFetching={auditQuery.isFetching}
          isError={auditQuery.isError}
          isForbidden={auditQuery.isForbidden}
          errorTitle={auditQuery.errorTitle}
          errorDetail={auditQuery.errorDetail}
          onInspect={setSelectedEvent}
          onRetry={auditQuery.refetch}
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
      <AuditEventDrawer event={selectedEvent} onClose={() => setSelectedEvent(null)} />
    </div>
  );
}
