import { useMutation, useQueryClient } from '@tanstack/react-query';
import { runReconciliation } from '@/modules/reconciliation/api/reconciliationApi';
import type { ReconciliationRunResponse } from '@/modules/reconciliation/domain/reconciliation.types';
import { type ApiError, parseProblemDetail } from '@/shared/types/problemDetail';

export interface UseRunReconciliationOptions {
  onSuccess?: (result: ReconciliationRunResponse) => void;
  onError?: (error: ApiError) => void;
}

export function useRunReconciliation(options?: UseRunReconciliationOptions) {
  const queryClient = useQueryClient();

  const mutation = useMutation<ReconciliationRunResponse, ApiError, string | undefined>({
    mutationFn: (tenantId) => runReconciliation(tenantId),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ['anomalies'] });
      options?.onSuccess?.(result);
    },
    onError: (rawError) => {
      options?.onError?.(parseProblemDetail(rawError));
    },
  });

  const error: ApiError | null = mutation.error ? parseProblemDetail(mutation.error) : null;

  return {
    run: (tenantId?: string) => mutation.mutate(tenantId),
    isPending: mutation.isPending,
    lastRun: mutation.data ?? null,
    error,
    reset: mutation.reset,
  };
}
