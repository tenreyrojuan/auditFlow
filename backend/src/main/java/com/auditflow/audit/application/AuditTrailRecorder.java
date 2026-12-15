package com.auditflow.audit.application;

import java.time.Instant;

/**
 * Cross-module port for recording immutable audit entries inside business transactions.
 */
public interface AuditTrailRecorder {

    record AuditEntryCommand(
            String tenantId,
            String entityType,
            Long entityId,
            String action,
            String previousState,
            String newState,
            Long actorUserId,
            String actorRole,
            String reason,
            String metadataJson
    ) {
    }

    void record(AuditEntryCommand command);

    void record(AuditEntryCommand command, Instant occurredAt);
}
