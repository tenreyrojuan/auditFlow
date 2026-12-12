package com.auditflow.audit.application;

import com.auditflow.audit.domain.AuditLog;

import java.time.Instant;

/**
 * Immutable read projection of an audit trail entry.
 */
public record AuditLogResponse(
        Long id,
        String tenantId,
        String entityType,
        Long entityId,
        String action,
        String previousState,
        String newState,
        Long actorUserId,
        String actorRole,
        String reason,
        String metadataJson,
        Instant occurredAt
) {
    public static AuditLogResponse from(AuditLog auditLog) {
        return new AuditLogResponse(
                auditLog.getId(),
                auditLog.getTenantId(),
                auditLog.getEntityType(),
                auditLog.getEntityId(),
                auditLog.getAction(),
                auditLog.getPreviousState(),
                auditLog.getNewState(),
                auditLog.getActorUserId(),
                auditLog.getActorRole(),
                auditLog.getReason(),
                auditLog.getMetadataJson(),
                auditLog.getOccurredAt()
        );
    }
}
