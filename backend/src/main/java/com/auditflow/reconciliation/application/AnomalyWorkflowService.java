package com.auditflow.reconciliation.application;

import com.auditflow.audit.application.AuditTrailRecorder;
import com.auditflow.identity.application.AuthenticatedUser;
import com.auditflow.identity.domain.UserRole;
import com.auditflow.reconciliation.domain.AnomalySeverity;
import com.auditflow.reconciliation.domain.AnomalyStatus;
import com.auditflow.reconciliation.domain.ReconciliationAnomaly;
import com.auditflow.reconciliation.infrastructure.persistence.ReconciliationAnomalyJpaRepository;
import com.auditflow.shared.domain.DomainException;
import com.auditflow.shared.domain.PageResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Application service for querying anomalies and enforcing state transitions with audit logging.
 */
@Service
public class AnomalyWorkflowService {

    private static final String AUDIT_ENTITY_TYPE = "RECONCILIATION_ANOMALY";
    private static final String AUDIT_ACTION_TRANSITION = "STATUS_TRANSITION";

    private final ReconciliationAnomalyJpaRepository anomalyRepository;
    private final AuditTrailRecorder auditTrailRecorder;

    public AnomalyWorkflowService(
            ReconciliationAnomalyJpaRepository anomalyRepository,
            AuditTrailRecorder auditTrailRecorder
    ) {
        this.anomalyRepository = anomalyRepository;
        this.auditTrailRecorder = auditTrailRecorder;
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasAnyRole('ANALYST', 'SUPERVISOR', 'ADMIN')")
    public PageResponse<AnomalyResponse> listAnomalies(
            String tenantId,
            AnomalyStatus status,
            AnomalySeverity severity,
            Pageable pageable
    ) {
        Page<AnomalyResponse> page = anomalyRepository
                .searchByTenant(tenantId, status, severity, pageable)
                .map(AnomalyResponse::from);
        return PageResponse.from(page);
    }

    @Transactional
    @PreAuthorize("hasAnyRole('ANALYST', 'SUPERVISOR', 'ADMIN')")
    public AnomalyResponse transitionStatus(
            Long anomalyId,
            TransitionAnomalyRequest request,
            AuthenticatedUser actor
    ) {
        if (request.targetStatus() == AnomalyStatus.CLOSED
                && actor.role() != UserRole.SUPERVISOR
                && actor.role() != UserRole.ADMIN) {
            throw new AccessDeniedException("Solo un SUPERVISOR o ADMIN puede cerrar una anomalía.");
        }

        ReconciliationAnomaly anomaly = anomalyRepository
                .findByIdAndTenantIdAndDeletedAtIsNull(anomalyId, actor.tenantId())
                .orElseThrow(() -> new DomainException(
                        "ANOMALY_NOT_FOUND",
                        "No se encontró la anomalía con id " + anomalyId + ".",
                        HttpStatus.NOT_FOUND
                ));

        AnomalyStatus previousStatus = anomaly.transitionTo(
                request.targetStatus(),
                actor.userId(),
                request.resolutionNote()
        );

        ReconciliationAnomaly saved = anomalyRepository.save(anomaly);

        auditTrailRecorder.record(new AuditTrailRecorder.AuditEntryCommand(
                actor.tenantId(),
                AUDIT_ENTITY_TYPE,
                saved.getId(),
                AUDIT_ACTION_TRANSITION,
                previousStatus.name(),
                saved.getStatus().name(),
                actor.userId(),
                actor.role().name(),
                request.resolutionNote(),
                null
        ));

        return AnomalyResponse.from(saved);
    }
}
