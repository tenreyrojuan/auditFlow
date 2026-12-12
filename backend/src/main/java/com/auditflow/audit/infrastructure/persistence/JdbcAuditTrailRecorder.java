package com.auditflow.audit.infrastructure.persistence;

import com.auditflow.audit.application.AuditTrailRecorder;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.Instant;

/**
 * Append-only JDBC implementation of AuditTrailRecorder writing to audit_logs
 * within the caller's active transaction.
 */
@Repository
public class JdbcAuditTrailRecorder implements AuditTrailRecorder {

    private static final String INSERT_SQL = """
            INSERT INTO audit_logs (
                tenant_id,
                entity_type,
                entity_id,
                action,
                previous_state,
                new_state,
                actor_user_id,
                actor_role,
                reason,
                metadata_json,
                occurred_at
            ) VALUES (
                :tenantId,
                :entityType,
                :entityId,
                :action,
                :previousState,
                :newState,
                :actorUserId,
                :actorRole,
                :reason,
                :metadataJson,
                :occurredAt
            )
            """;

    private final NamedParameterJdbcTemplate jdbcTemplate;

    public JdbcAuditTrailRecorder(NamedParameterJdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void record(AuditEntryCommand command) {
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("tenantId", command.tenantId())
                .addValue("entityType", command.entityType())
                .addValue("entityId", command.entityId())
                .addValue("action", command.action())
                .addValue("previousState", command.previousState())
                .addValue("newState", command.newState())
                .addValue("actorUserId", command.actorUserId())
                .addValue("actorRole", command.actorRole())
                .addValue("reason", command.reason())
                .addValue("metadataJson", command.metadataJson())
                .addValue("occurredAt", Timestamp.from(Instant.now()));

        jdbcTemplate.update(INSERT_SQL, params);
    }
}
