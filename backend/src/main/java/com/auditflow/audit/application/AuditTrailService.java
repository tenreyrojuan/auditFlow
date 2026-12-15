package com.auditflow.audit.application;

import com.auditflow.audit.domain.AuditLog;
import com.auditflow.audit.infrastructure.persistence.JpaAuditLogRepository;
import com.auditflow.shared.application.PageRequests;
import com.auditflow.shared.domain.DomainException;
import com.auditflow.shared.domain.PageResponse;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Objects;

/**
 * Application service for append-only audit trail recording and paginated querying.
 */
@Service
public class AuditTrailService implements AuditTrailRecorder {

    private final JpaAuditLogRepository auditLogRepository;

    public AuditTrailService(JpaAuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Override
    @Transactional
    public void record(AuditEntryCommand command) {
        record(command, null);
    }

    @Override
    @Transactional
    public void record(AuditEntryCommand command, Instant occurredAt) {
        Objects.requireNonNull(command, "Audit entry command is required");
        AuditLog entry = new AuditLog(
                command.tenantId(),
                command.entityType(),
                command.entityId(),
                command.action(),
                command.previousState(),
                command.newState(),
                command.actorUserId(),
                command.actorRole(),
                command.reason(),
                command.metadataJson(),
                occurredAt
        );
        auditLogRepository.save(entry);
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasAnyRole('SUPERVISOR', 'ADMIN')")
    public PageResponse<AuditLogResponse> findAuditLogs(
            String tenantId,
            String entityType,
            Long entityId,
            int page,
            int size
    ) {
        String normalizedEntityType = (entityType == null || entityType.isBlank()) ? null : entityType.trim();

        Page<AuditLogResponse> resultPage = auditLogRepository
                .findFiltered(tenantId, normalizedEntityType, entityId, PageRequests.of(page, size))
                .map(AuditLogResponse::from);

        return PageResponse.from(resultPage);
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasAnyRole('SUPERVISOR', 'ADMIN')")
    public AuditLogResponse getAuditLog(Long id, String tenantId) {
        AuditLog entry = auditLogRepository.findByIdAndTenantId(id, tenantId)
                .orElseThrow(() -> new DomainException(
                        "AUDIT_LOG_NOT_FOUND",
                        "No se encontró el evento de auditoría con id " + id + ".",
                        HttpStatus.NOT_FOUND
                ));
        return AuditLogResponse.from(entry);
    }
}
