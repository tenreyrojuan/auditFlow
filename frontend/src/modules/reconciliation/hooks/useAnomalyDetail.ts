import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { fetchAnomalies } from '@/modules/reconciliation/api/reconciliationApi';
import type { ReconciliationAnomaly } from '@/modules/reconciliation/domain/reconciliation.types';
import type { PageResponse } from '@/shared/types/pagination';
import { type ApiError, parseProblemDetail } from '@/shared/types/problemDetail';

export interface UseAnomalyDetailParams {
  idParam: string | undefined;
  stateAnomaly: ReconciliationAnomaly | null;
  tenantId?: string;
}

function parsePositiveId(raw: string | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw.trim())) {
    return null;
  }
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function findAnomalyInCache(
  queriesData: ReadonlyArray<readonly [unknown, PageResponse<ReconciliationAnomaly> | undefined]>,
  targetId: number,
): ReconciliationAnomaly | null {
  for (const [, page] of queriesData) {
    const match = page?.content.find((item) => item.id === targetId);
    if (match) {
      return match;
    }
  }
  return null;
}

export function useAnomalyDetail({ idParam, stateAnomaly, tenantId }: UseAnomalyDetailParams) {
  const queryClient = useQueryClient();
  const anomalyId = parsePositiveId(idParam);
  const [updatedAnomaly, setUpdatedAnomaly] = useState<ReconciliationAnomaly | null>(null);

  const cachedAnomaly = useMemo(() => {
    if (anomalyId === null) {
      return null;
    }
    if (updatedAnomaly && updatedAnomaly.id === anomalyId) {
      return updatedAnomaly;
    }
    if (stateAnomaly && stateAnomaly.id === anomalyId) {
      return stateAnomaly;
    }
    const queries = queryClient.getQueriesData<PageResponse<ReconciliationAnomaly>>({
      queryKey: ['anomalies'],
    });
    return findAnomalyInCache(queries, anomalyId);
  }, [anomalyId, queryClient, stateAnomaly, updatedAnomaly]);

  const fallbackQuery = useQuery<PageResponse<ReconciliationAnomaly>, ApiError>({
    queryKey: ['anomalies', 'detail-fallback', tenantId, anomalyId],
    queryFn: () => fetchAnomalies({ tenantId, page: 0, size: 100 }),
    enabled: anomalyId !== null && cachedAnomaly === null,
    retry: 1,
  });

  const fallbackAnomaly = useMemo(() => {
    if (anomalyId === null || !fallbackQuery.data) {
      return null;
    }
    return fallbackQuery.data.content.find((item) => item.id === anomalyId) ?? null;
  }, [anomalyId, fallbackQuery.data]);

  const anomaly = cachedAnomaly ?? fallbackAnomaly;
  const error: ApiError | null = fallbackQuery.error
    ? parseProblemDetail(fallbackQuery.error)
    : null;

  return {
    anomalyId,
    anomaly,
    isLoading: cachedAnomaly === null && fallbackQuery.isLoading,
    isError: cachedAnomaly === null && fallbackQuery.isError,
    error,
    setUpdatedAnomaly,
  };
}
