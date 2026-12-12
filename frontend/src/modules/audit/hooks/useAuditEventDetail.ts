import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { fetchAuditLogs } from '@/modules/audit/api/auditApi';
import type { AuditLogEntry } from '@/modules/audit/domain/audit.types';
import type { PageResponse } from '@/shared/types/pagination';
import { type ApiError, parseProblemDetail } from '@/shared/types/problemDetail';

export interface UseAuditEventDetailParams {
  idParam: string | undefined;
  stateEvent: AuditLogEntry | null;
  tenantId: string;
}

function parsePositiveId(raw: string | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw.trim())) {
    return null;
  }
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function findAuditEventInCache(
  queriesData: ReadonlyArray<readonly [unknown, PageResponse<AuditLogEntry> | undefined]>,
  targetId: number,
): AuditLogEntry | null {
  for (const [, page] of queriesData) {
    const match = page?.content.find((entry) => entry.id === targetId);
    if (match) {
      return match;
    }
  }
  return null;
}

export function useAuditEventDetail({
  idParam,
  stateEvent,
  tenantId,
}: UseAuditEventDetailParams) {
  const queryClient = useQueryClient();
  const eventId = parsePositiveId(idParam);

  const cachedEvent = useMemo(() => {
    if (eventId === null) {
      return null;
    }
    if (stateEvent && stateEvent.id === eventId) {
      return stateEvent;
    }
    const queries = queryClient.getQueriesData<PageResponse<AuditLogEntry>>({
      queryKey: ['audit-logs'],
    });
    return findAuditEventInCache(queries, eventId);
  }, [eventId, queryClient, stateEvent]);

  const fallbackQuery = useQuery<PageResponse<AuditLogEntry>, ApiError>({
    queryKey: ['audit-logs', 'detail-fallback', tenantId, eventId],
    queryFn: () => fetchAuditLogs({ tenantId, page: 0, size: 100 }),
    enabled: eventId !== null && cachedEvent === null && Boolean(tenantId),
    retry: (failureCount, error) => {
      const parsed = parseProblemDetail(error);
      if (parsed.status === 401 || parsed.status === 403 || parsed.status === 400) {
        return false;
      }
      return failureCount < 1;
    },
  });

  const fallbackEvent = useMemo(() => {
    if (eventId === null || !fallbackQuery.data) {
      return null;
    }
    return fallbackQuery.data.content.find((entry) => entry.id === eventId) ?? null;
  }, [eventId, fallbackQuery.data]);

  const parsedError = fallbackQuery.error ? parseProblemDetail(fallbackQuery.error) : null;

  return {
    eventId,
    event: cachedEvent ?? fallbackEvent,
    isLoading: cachedEvent === null && fallbackQuery.isLoading,
    isError: cachedEvent === null && fallbackQuery.isError,
    error: parsedError,
  };
}
