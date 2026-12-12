import { useMutation, useQueryClient } from '@tanstack/react-query';
import { runReconciliation } from '@/modules/reconciliation/api/reconciliationApi';
import type { ReconciliationRunResponse } from '@/modules/reconciliation/domain/reconciliation.types';
import { type ApiError, parseProblemDetail } from '@/shared/types/problemDetail';

export function useRunReconciliation() {
  const queryClient = useQueryClient();

  const mutation = useMutation<ReconciliationRunResponse, ApiError, string | undefined>({
    mutationFn: (tenantId) => runReconciliation(tenantId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['anomalies'] });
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
