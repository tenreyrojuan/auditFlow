import { useMutation, useQueryClient } from '@tanstack/react-query';
import { transitionAnomalyStatus } from '@/modules/reconciliation/api/reconciliationApi';
import type {
  ReconciliationAnomaly,
  TransitionAnomalyInput,
} from '@/modules/reconciliation/domain/reconciliation.types';
import { ApiError, parseProblemDetail } from '@/shared/types/problemDetail';

const GENERIC_FALLBACK_DETAIL = 'No se pudo completar la solicitud. Intentá nuevamente.';

function parseTransitionError(error: unknown): ApiError {
  const parsed = parseProblemDetail(error);

  if (parsed.status === 403) {
    return new ApiError({
      status: parsed.status,
      title: 'Permiso insuficiente',
      detail:
        parsed.detail === GENERIC_FALLBACK_DETAIL
          ? 'No tiene permisos suficientes para ejecutar esta transición. El cierre definitivo requiere rol Supervisor o Administrador.'
          : parsed.detail,
      code: parsed.code,
      type: parsed.type,
      instance: parsed.instance,
      errors: parsed.errors,
      timestamp: parsed.timestamp,
    });
  }

  if (parsed.status === 409) {
    return new ApiError({
      status: parsed.status,
      title: 'Transición inválida o registro cerrado',
      detail:
        parsed.detail === GENERIC_FALLBACK_DETAIL
          ? 'La transición solicitada no es válida para el estado actual o la anomalía ya se encuentra cerrada.'
          : parsed.detail,
      code: parsed.code,
      type: parsed.type,
      instance: parsed.instance,
      errors: parsed.errors,
      timestamp: parsed.timestamp,
    });
  }

  return parsed;
}

export interface UseTransitionAnomalyOptions {
  onSuccess?: (updatedAnomaly: ReconciliationAnomaly) => void;
}

/**
 * Strictly pessimistic state transition mutation.
 * Never performs optimistic cache updates; waits for HTTP 200 OK before updating state and invalidating queries.
 */
export function useTransitionAnomaly(options?: UseTransitionAnomalyOptions) {
  const queryClient = useQueryClient();

  const mutation = useMutation<ReconciliationAnomaly, ApiError, TransitionAnomalyInput>({
    mutationFn: transitionAnomalyStatus,
    onSuccess: async (updatedAnomaly) => {
      options?.onSuccess?.(updatedAnomaly);
      await queryClient.invalidateQueries({ queryKey: ['anomalies'] });
    },
  });

  const error: ApiError | null = mutation.error ? parseTransitionError(mutation.error) : null;

  return {
    transition: (input: TransitionAnomalyInput) => mutation.mutate(input),
    isPending: mutation.isPending,
    error,
    reset: mutation.reset,
  };
}
