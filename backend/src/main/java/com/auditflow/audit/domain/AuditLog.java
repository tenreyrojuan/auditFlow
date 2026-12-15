package com.auditflow.audit.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import org.hibernate.annotations.Immutable;

import java.time.Instant;
import java.util.Objects;

/**
 * Strictly append-only immutable audit trail entity.
 * No setters, no soft delete, no physical delete.
 */
@Entity
@Immutable
@Table(name = "audit_logs")
public class AuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "tenant_id", nullable = false, updatable = false, length = 64)
    private String tenantId;

    @Column(name = "entity_type", nullable = false, updatable = false, length = 64)
    private String entityType;

    @Column(name = "entity_id", nullable = false, updatable = false)
    private Long entityId;

    @Column(name = "action", nullable = false, updatable = false, length = 64)
    private String action;

    @Column(name = "previous_state", updatable = false, length = 40)
    private String previousState;

    @Column(name = "new_state", updatable = false, length = 40)
    private String newState;

    @Column(name = "actor_user_id", nullable = false, updatable = false)
    private Long actorUserId;

    @Column(name = "actor_role", nullable = false, updatable = false, length = 30)
    private String actorRole;

    @Column(name = "reason", updatable = false, length = 500)
    private String reason;

    @Column(name = "metadata_json", updatable = false, columnDefinition = "JSON")
    private String metadataJson;

    @Column(name = "occurred_at", nullable = false, updatable = false)
    private Instant occurredAt;

    protected AuditLog() {
        // Required by JPA
    }

    public AuditLog(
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
        this(
                tenantId,
                entityType,
                entityId,
                action,
                previousState,
                newState,
                actorUserId,
                actorRole,
                reason,
                metadataJson,
                null
        );
    }

    public AuditLog(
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
        this.tenantId = Objects.requireNonNull(tenantId, "tenantId must not be null");
        this.entityType = Objects.requireNonNull(entityType, "entityType must not be null");
        this.entityId = Objects.requireNonNull(entityId, "entityId must not be null");
        this.action = Objects.requireNonNull(action, "action must not be null");
        this.previousState = previousState;
        this.newState = newState;
        this.actorUserId = Objects.requireNonNull(actorUserId, "actorUserId must not be null");
        this.actorRole = Objects.requireNonNull(actorRole, "actorRole must not be null");
        this.reason = reason;
        this.metadataJson = metadataJson;
        this.occurredAt = occurredAt;
    }

    @PrePersist
    protected void onPersist() {
        if (this.occurredAt == null) {
            this.occurredAt = Instant.now();
        }
    }

    public Long getId() {
        return id;
    }

    public String getTenantId() {
        return tenantId;
    }

    public String getEntityType() {
        return entityType;
    }

    public Long getEntityId() {
        return entityId;
    }

    public String getAction() {
        return action;
    }

    public String getPreviousState() {
        return previousState;
    }

    public String getNewState() {
        return newState;
    }

    public Long getActorUserId() {
        return actorUserId;
    }

    public String getActorRole() {
        return actorRole;
    }

    public String getReason() {
        return reason;
    }

    public String getMetadataJson() {
        return metadataJson;
    }

    public Instant getOccurredAt() {
        return occurredAt;
    }
}
