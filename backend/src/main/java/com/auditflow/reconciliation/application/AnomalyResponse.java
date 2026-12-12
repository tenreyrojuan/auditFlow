package com.auditflow.reconciliation.application;

import com.auditflow.reconciliation.domain.AnomalySeverity;
import com.auditflow.reconciliation.domain.AnomalyStatus;
import com.auditflow.reconciliation.domain.ReconciliationAnomaly;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/**
 * API representation of a persisted reconciliation anomaly.
 */
public record AnomalyResponse(
        Long id,
        String tenantId,
        String ruleCode,
        AnomalySeverity severity,
        AnomalyStatus status,
        Long primaryRecordId,
        Long secondaryRecordId,
        String cuit,
        LocalDate issueDate,
        BigDecimal expectedAmount,
        BigDecimal actualAmount,
        BigDecimal varianceAmount,
        String description,
        String resolutionNotes,
        Long assignedTo,
        Long resolvedBy,
        Instant resolvedAt,
        Instant createdAt,
        Instant updatedAt
) {
    public static AnomalyResponse from(ReconciliationAnomaly anomaly) {
        return new AnomalyResponse(
                anomaly.getId(),
                anomaly.getTenantId(),
                anomaly.getRuleCode(),
                anomaly.getSeverity(),
                anomaly.getStatus(),
                anomaly.getPrimaryRecordId(),
                anomaly.getSecondaryRecordId(),
                anomaly.getCuit(),
                anomaly.getIssueDate(),
                anomaly.getExpectedAmount(),
                anomaly.getActualAmount(),
                anomaly.getVarianceAmount(),
                anomaly.getDescription(),
                anomaly.getResolutionNotes(),
                anomaly.getAssignedTo(),
                anomaly.getResolvedBy(),
                anomaly.getResolvedAt(),
                anomaly.getCreatedAt(),
                anomaly.getUpdatedAt()
        );
    }
}
