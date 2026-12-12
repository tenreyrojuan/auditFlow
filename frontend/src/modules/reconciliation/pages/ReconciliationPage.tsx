import { useState } from 'react';
import { useAuth } from '@/app/providers/AuthContext';
import { AnomaliesTable } from '@/modules/reconciliation/components/AnomaliesTable';
import { AnomalyDetailDrawer } from '@/modules/reconciliation/components/AnomalyDetailDrawer';
import { ReconciliationToolbar } from '@/modules/reconciliation/components/ReconciliationToolbar';
import type { AnomalyFilters, ReconciliationAnomaly } from '@/modules/reconciliation/domain/reconciliation.types';
import { useAnomalies } from '@/modules/reconciliation/hooks/useAnomalies';
import { useRunReconciliation } from '@/modules/reconciliation/hooks/useRunReconciliation';
import { useTransitionAnomaly } from '@/modules/reconciliation/hooks/useTransitionAnomaly';
import { TablePagination } from '@/shared/ui/TablePagination';

const DEFAULT_PAGE_SIZE = 20;

export function ReconciliationPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState<AnomalyFilters>({});
  const [page, setPage] = useState(0);
  const [selectedAnomaly, setSelectedAnomaly] = useState<ReconciliationAnomaly | null>(null);

  const anomaliesQuery = useAnomalies({ tenantId: user?.tenantId, ...filters, page, size: DEFAULT_PAGE_SIZE });
  const runMutation = useRunReconciliation();
  const transitionMutation = useTransitionAnomaly({ onSuccess: setSelectedAnomaly });

  const handleFiltersChange = (nextFilters: AnomalyFilters) => {
    setFilters(nextFilters);
    setPage(0);
  };

  const handleSelectAnomaly = (anomaly: ReconciliationAnomaly) => {
    transitionMutation.reset();
    setSelectedAnomaly(anomaly);
  };

  const handleCloseDrawer = () => {
    if (transitionMutation.isPending) return;
    transitionMutation.reset();
    setSelectedAnomaly(null);
  };

  return (
    <div className="space-y-4">
      <ReconciliationToolbar
        filters={filters}
        isRunning={runMutation.isPending}
        lastRun={runMutation.lastRun}
        runError={runMutation.error}
        onRunReconciliation={() => runMutation.run(user?.tenantId)}
        onDismissRunFeedback={runMutation.reset}
        onFiltersChange={handleFiltersChange}
        onResetFilters={() => handleFiltersChange({})}
      />
      <section className="overflow-hidden rounded-md border border-hairline bg-surface">
        <AnomaliesTable
          anomalies={anomaliesQuery.anomalies}
          page={page}
          size={DEFAULT_PAGE_SIZE}
          totalPages={anomaliesQuery.data?.totalPages ?? 1}
          selectedAnomalyId={selectedAnomaly?.id ?? null}
          isLoading={anomaliesQuery.isLoading}
          isFetching={anomaliesQuery.isFetching}
          error={anomaliesQuery.error}
          onRetry={() => void anomaliesQuery.refetch()}
          onSelectAnomaly={handleSelectAnomaly}
        />
        {anomaliesQuery.data && !anomaliesQuery.error && (
          <TablePagination
            page={anomaliesQuery.data.page}
            pageSize={anomaliesQuery.data.size}
            totalPages={anomaliesQuery.data.totalPages}
            totalElements={anomaliesQuery.data.totalElements}
            isFirst={anomaliesQuery.data.first}
            isLast={anomaliesQuery.data.last}
            isFetching={anomaliesQuery.isFetching}
            itemLabel="anomalías"
            onPageChange={setPage}
          />
        )}
      </section>
      {selectedAnomaly && user && (
        <AnomalyDetailDrawer
          anomaly={selectedAnomaly}
          userRole={user.role}
          isSubmitting={transitionMutation.isPending}
          transitionError={transitionMutation.error}
          onClose={handleCloseDrawer}
          onTransition={transitionMutation.transition}
        />
      )}
    </div>
  );
}
