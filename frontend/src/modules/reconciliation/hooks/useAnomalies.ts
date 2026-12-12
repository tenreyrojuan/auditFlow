import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { fetchAnomalies } from '@/modules/reconciliation/api/reconciliationApi';
import type { FetchAnomaliesParams } from '@/modules/reconciliation/domain/reconciliation.types';
import { type ApiError, parseProblemDetail } from '@/shared/types/problemDetail';

export function useAnomalies({ tenantId, status, severity, page, size }: FetchAnomaliesParams) {
  const query = useQuery({
    queryKey: ['anomalies', tenantId, status, severity, page, size] as const,
    queryFn: () => fetchAnomalies({ tenantId, status, severity, page, size }),
    placeholderData: keepPreviousData,
  });

  const apiError: ApiError | null = query.error ? parseProblemDetail(query.error) : null;

  return {
    data: query.data,
    anomalies: query.data?.content ?? [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: apiError,
    refetch: query.refetch,
  };
}
