export type AuditBadgeTone = 'neutral' | 'closed' | 'info' | 'warning' | 'success' | 'danger';

/**
 * Immutable read projection aligned 1:1 with backend AuditLogResponse.
 */
export interface AuditLogEntry {
  id: number;
  tenantId: string;
  entityType: string;
  entityId: number | null;
  action: string;
  previousState: string | null;
  newState: string | null;
  actorUserId: number | null;
  actorRole: string | null;
  actorEmail?: string | null;
  actorName?: string | null;
  reason: string | null;
  metadataJson: string | null;
  occurredAt: string;
}

export interface AuditFilters {
  entityType: string;
  entityId: string;
}

export interface AuditLogsQueryParams {
  tenantId: string;
  entityType?: string;
  entityId?: number;
  page: number;
  size: number;
}

export interface AuditEntityTypeOption {
  value: string;
  label: string;
}
