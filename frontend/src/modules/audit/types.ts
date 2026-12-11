export interface AuditLogEntry {
  id: number;
  entityType: string;
  entityId: number;
  action: string;
  previousState: string | null;
  newState: string | null;
  actorUserId: number;
  actorRole: string;
  reason: string | null;
  occurredAt: string;
}
