import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { fetchAuditLogs } from '@/modules/audit/api/auditApi';
import type { AuditLogEntry, AuditLogsQueryParams } from '@/modules/audit/domain/audit.types';
import type { PageResponse } from '@/shared/types/pagination';
import { type ApiError, parseProblemDetail } from '@/shared/types/problemDetail';

export interface AuditLogsPageMeta {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface UseAuditLogsResult {
  entries: AuditLogEntry[];
  pageMeta: AuditLogsPageMeta;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  isForbidden: boolean;
  error: ApiError | null;
  errorTitle: string | null;
  errorDetail: string | null;
  refetch: () => void;
}

export function useAuditLogs({
  tenantId,
  entityType,
  entityId,
  page,
  size,
}: AuditLogsQueryParams): UseAuditLogsResult {
  const normalizedEntityType = entityType?.trim() || undefined;

  const query = useQuery<PageResponse<AuditLogEntry>, ApiError>({
    queryKey: ['audit-logs', tenantId, normalizedEntityType, entityId, page, size],
    queryFn: () =>
      fetchAuditLogs({
        tenantId,
        entityType: normalizedEntityType,
        entityId,
        page,
        size,
      }),
    placeholderData: keepPreviousData,
    enabled: Boolean(tenantId),
    retry: (failureCount, error) => {
      const parsed = parseProblemDetail(error);
      if (parsed.status === 401 || parsed.status === 403 || parsed.status === 400) {
        return false;
      }
      return failureCount < 2;
    },
  });

  const parsedError = query.error ? parseProblemDetail(query.error) : null;
  const isForbidden = parsedError?.status === 403;

  const errorTitle = parsedError
    ? isForbidden
      ? 'Acceso restringido al registro de auditoría'
      : parsedError.title
    : null;

  const errorDetail = parsedError
    ? isForbidden
      ? parsedError.detail ||
        'Tu rol no tiene permisos para consultar la pista de auditoría. Se requiere Supervisor o Administrador.'
      : parsedError.detail
    : null;

  const pageMeta: AuditLogsPageMeta = {
    page: query.data?.page ?? page,
    size: query.data?.size ?? size,
    totalElements: query.data?.totalElements ?? 0,
    totalPages: query.data?.totalPages ?? 0,
    first: query.data?.first ?? true,
    last: query.data?.last ?? true,
  };

  return {
    entries: query.data?.content ?? [],
    pageMeta,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    isForbidden,
    error: parsedError,
    errorTitle,
    errorDetail,
    refetch: () => {
      void query.refetch();
    },
  };
}
