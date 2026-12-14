import type { AuditLogEntry, AuditLogsQueryParams } from '@/modules/audit/domain/audit.types';
import { httpClient } from '@/shared/api/httpClient';
import type { PageResponse } from '@/shared/types/pagination';

export async function fetchAuditLogs({
  tenantId,
  entityType,
  entityId,
  page,
  size,
}: AuditLogsQueryParams): Promise<PageResponse<AuditLogEntry>> {
  const params: Record<string, string | number> = {
    tenantId,
    page,
    size,
  };

  const normalizedEntityType = entityType?.trim();
  if (normalizedEntityType) {
    params.entityType = normalizedEntityType;
  }

  if (entityId !== undefined && Number.isFinite(entityId)) {
    params.entityId = entityId;
  }

  const { data } = await httpClient.get<PageResponse<AuditLogEntry>>('/api/v1/audit-logs', {
    params,
  });

  return data;
}

export async function fetchAuditLogById(id: number, tenantId?: string): Promise<AuditLogEntry> {
  const params = tenantId ? { tenantId } : undefined;
  const { data } = await httpClient.get<AuditLogEntry>(`/api/v1/audit-logs/${id}`, {
    params,
  });
  return data;
}
