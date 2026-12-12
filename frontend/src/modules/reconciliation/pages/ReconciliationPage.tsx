import { Loader2, Play } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { AnomaliesTable } from '@/modules/reconciliation/components/AnomaliesTable';
import { ReconciliationMetricsStrip } from '@/modules/reconciliation/components/ReconciliationMetricsStrip';
import {
  ReconciliationFiltersBar,
  ReconciliationToolbar,
} from '@/modules/reconciliation/components/ReconciliationToolbar';
import {
  computeReconciliationMetrics,
  formatCountAr,
} from '@/modules/reconciliation/domain/reconciliation.rules';
import type {
  AnomalyFilters,
  ReconciliationAnomaly,
} from '@/modules/reconciliation/domain/reconciliation.types';
import { useAnomalies } from '@/modules/reconciliation/hooks/useAnomalies';
import { useRunReconciliation } from '@/modules/reconciliation/hooks/useRunReconciliation';
import { humanizeBackendText } from '@/shared/domain/domainLabels';
import { Button } from '@/shared/ui/Button';
import { PageHeader } from '@/shared/ui/PageHeader';
import { TablePagination } from '@/shared/ui/TablePagination';
import { useToast } from '@/shared/ui/ToastProvider';

const DEFAULT_PAGE_SIZE = 20;

export function ReconciliationPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [filters, setFilters] = useState<AnomalyFilters>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [page, setPage] = useState(0);

  const anomaliesQuery = useAnomalies({
    tenantId: user?.tenantId,
    ...filters,
    page,
    size: DEFAULT_PAGE_SIZE,
  });

  const runMutation = useRunReconciliation({
    onSuccess: (result) => {
      toast.show(
        `Conciliación completada: ${formatCountAr(result.newAnomaliesCreated)} nuevas anomalías (${formatCountAr(result.skippedExisting)} ya registradas).`,
      );
    },
    onError: (error) => {
      toast.show(humanizeBackendText(error.detail), {
        title: error.title,
        tone: 'danger',
      });
    },
  });

  const metrics = useMemo(
    () =>
      computeReconciliationMetrics(
        anomaliesQuery.anomalies,
        anomaliesQuery.data?.totalElements,
      ),
    [anomaliesQuery.anomalies, anomaliesQuery.data?.totalElements],
  );

  const handleFiltersChange = (nextFilters: AnomalyFilters) => {
    setFilters(nextFilters);
    setPage(0);
  };

  const handleResetAllFilters = () => {
    setFilters({});
    setSearchQuery('');
    setMinAmount('');
    setPage(0);
  };

  const handleSelectAnomaly = (anomaly: ReconciliationAnomaly) => {
    navigate(`/reconciliation/${anomaly.id}`, { state: { anomaly } });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Conciliación y anomalías"
        subtitle="Cruce automático de comprobantes y seguimiento controlado de desvíos hasta su cierre."
        actions={
          <Button
            variant="primary"
            size="md"
            disabled={runMutation.isPending}
            onClick={() => runMutation.run(user?.tenantId)}
          >
            {runMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {runMutation.isPending ? 'Ejecutando conciliación...' : 'Ejecutar conciliación'}
            </span>
          </Button>
        }
      />

      <ReconciliationMetricsStrip metrics={metrics} isLoading={anomaliesQuery.isLoading} />

      <ReconciliationToolbar
        userRole={user?.role}
        filters={filters}
        onFiltersChange={handleFiltersChange}
      />

      <section className="overflow-hidden rounded-md border border-hairline bg-surface">
        <ReconciliationFiltersBar
          filters={filters}
          searchQuery={searchQuery}
          minAmount={minAmount}
          onFiltersChange={handleFiltersChange}
          onSearchQueryChange={setSearchQuery}
          onMinAmountChange={setMinAmount}
          onResetFilters={handleResetAllFilters}
        />
        <AnomaliesTable
          anomalies={anomaliesQuery.anomalies}
          page={page}
          size={DEFAULT_PAGE_SIZE}
          totalPages={anomaliesQuery.data?.totalPages ?? 1}
          searchQuery={searchQuery}
          minAmount={minAmount}
          hasActiveFilters={Boolean(
            filters.status || filters.severity || searchQuery.trim() || minAmount.trim(),
          )}
          isLoading={anomaliesQuery.isLoading}
          isFetching={anomaliesQuery.isFetching}
          isRunning={runMutation.isPending}
          error={anomaliesQuery.error}
          onRetry={() => void anomaliesQuery.refetch()}
          onSelectAnomaly={handleSelectAnomaly}
          onResetFilters={handleResetAllFilters}
          onRunReconciliation={() => runMutation.run(user?.tenantId)}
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
    </div>
  );
}
