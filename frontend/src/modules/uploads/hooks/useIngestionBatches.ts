import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { fetchIngestionBatches } from '@/modules/uploads/api/uploadsApi';
import type { FetchIngestionBatchesParams } from '@/modules/uploads/domain/uploads.types';
import { parseProblemDetail } from '@/shared/types/problemDetail';

export function useIngestionBatches({ tenantId, page, size }: FetchIngestionBatchesParams) {
  const query = useQuery({
    queryKey: ['ingestions', tenantId, page, size] as const,
    queryFn: () => fetchIngestionBatches({ tenantId, page, size }),
    placeholderData: keepPreviousData,
    enabled: tenantId.trim().length > 0,
  });

  const errorMessage = query.isError ? parseProblemDetail(query.error).detail : null;

  return {
    data: query.data,
    batches: query.data?.content ?? [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    errorMessage,
    refetch: query.refetch,
  };
}
