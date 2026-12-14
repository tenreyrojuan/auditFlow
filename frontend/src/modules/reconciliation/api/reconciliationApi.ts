import type {
  FetchAnomaliesParams,
  ReconciliationAnomaly,
  ReconciliationRunResponse,
  TransitionAnomalyInput,
} from '@/modules/reconciliation/domain/reconciliation.types';
import { httpClient } from '@/shared/api/httpClient';
import type { PageResponse } from '@/shared/types/pagination';

export async function fetchAnomalies({
  tenantId,
  status,
  severity,
  page,
  size,
}: FetchAnomaliesParams): Promise<PageResponse<ReconciliationAnomaly>> {
  const params: Record<string, string | number> = { page, size };

  if (tenantId) {
    params.tenantId = tenantId;
  }
  if (status) {
    params.status = status;
  }
  if (severity) {
    params.severity = severity;
  }

  const { data } = await httpClient.get<PageResponse<ReconciliationAnomaly>>(
    '/api/v1/reconciliations/anomalies',
    { params },
  );
  return data;
}

export async function fetchAnomalyById(
  id: number,
  tenantId?: string,
): Promise<ReconciliationAnomaly> {
  const params = tenantId ? { tenantId } : undefined;
  const { data } = await httpClient.get<ReconciliationAnomaly>(
    `/api/v1/reconciliations/anomalies/${id}`,
    { params },
  );
  return data;
}

export async function runReconciliation(tenantId?: string): Promise<ReconciliationRunResponse> {
  const params = tenantId ? { tenantId } : undefined;
  const { data } = await httpClient.post<ReconciliationRunResponse>(
    '/api/v1/reconciliations/run',
    null,
    { params },
  );
  return data;
}

export async function transitionAnomalyStatus({
  id,
  targetStatus,
  resolutionNote,
}: TransitionAnomalyInput): Promise<ReconciliationAnomaly> {
  const trimmedNote = resolutionNote?.trim();
  const { data } = await httpClient.patch<ReconciliationAnomaly>(
    `/api/v1/reconciliations/anomalies/${id}/status`,
    {
      targetStatus,
      resolutionNote: trimmedNote ? trimmedNote : null,
    },
  );
  return data;
}
