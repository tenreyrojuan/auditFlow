package com.auditflow.reconciliation.domain;

import com.auditflow.shared.domain.BaseAuditEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/**
 * Plain Java JPA Entity for reconciliation anomalies (DECIMAL(19,4), State Machine enforced).
 */
@Entity
@Table(name = "reconciliation_anomalies")
public class ReconciliationAnomaly extends BaseAuditEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "tenant_id", nullable = false, length = 64)
    private String tenantId;

    @Column(name = "rule_code", nullable = false, length = 64)
    private String ruleCode;

    @Enumerated(EnumType.STRING)
    @Column(name = "severity", nullable = false, length = 20)
    private AnomalySeverity severity;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    private AnomalyStatus status = AnomalyStatus.DETECTED;

    @Column(name = "primary_record_id", nullable = false)
    private Long primaryRecordId;

    @Column(name = "secondary_record_id")
    private Long secondaryRecordId;

    @Column(name = "cuit", nullable = false, length = 20)
    private String cuit;

    @Column(name = "issue_date", nullable = false)
    private LocalDate issueDate;

    @Column(name = "expected_amount", nullable = false, precision = 19, scale = 4)
    private BigDecimal expectedAmount;

    @Column(name = "actual_amount", nullable = false, precision = 19, scale = 4)
    private BigDecimal actualAmount;

    @Column(name = "variance_amount", nullable = false, precision = 19, scale = 4)
    private BigDecimal varianceAmount;

    @Column(name = "description", nullable = false, length = 500)
    private String description;

    @Column(name = "resolution_notes", columnDefinition = "TEXT")
    private String resolutionNotes;

    @Column(name = "assigned_to")
    private Long assignedTo;

    @Column(name = "resolved_by")
    private Long resolvedBy;

    @Column(name = "resolved_at")
    private Instant resolvedAt;

    @Version
    @Column(name = "version", nullable = false)
    private long version;

    protected ReconciliationAnomaly() {
        // Required by JPA
    }

    public ReconciliationAnomaly(
            String tenantId,
            String ruleCode,
            AnomalySeverity severity,
            Long primaryRecordId,
            Long secondaryRecordId,
            String cuit,
            LocalDate issueDate,
            BigDecimal expectedAmount,
            BigDecimal actualAmount,
            BigDecimal varianceAmount,
            String description
    ) {
        this.tenantId = tenantId;
        this.ruleCode = ruleCode;
        this.severity = severity;
        this.status = AnomalyStatus.DETECTED;
        this.primaryRecordId = primaryRecordId;
        this.secondaryRecordId = secondaryRecordId;
        this.cuit = cuit;
        this.issueDate = issueDate;
        this.expectedAmount = expectedAmount;
        this.actualAmount = actualAmount;
        this.varianceAmount = varianceAmount;
        this.description = description;
    }

    public static ReconciliationAnomaly fromFinding(
            String tenantId,
            ReconciliationRuleStrategy.DetectedFinding finding
    ) {
        return new ReconciliationAnomaly(
                tenantId,
                finding.ruleCode(),
                finding.severity(),
                finding.primaryRecordId(),
                finding.secondaryRecordId(),
                finding.cuit(),
                finding.issueDate(),
                finding.expectedAmount(),
                finding.actualAmount(),
                finding.varianceAmount(),
                finding.description()
        );
    }

    public AnomalyStatus transitionTo(AnomalyStatus targetStatus, Long actorUserId, String notes) {
        return transitionTo(targetStatus, actorUserId, notes, Instant.now());
    }

    public AnomalyStatus transitionTo(
            AnomalyStatus targetStatus,
            Long actorUserId,
            String notes,
            Instant occurredAt
    ) {
        Instant effectiveTime = occurredAt != null ? occurredAt : Instant.now();
        AnomalyStatus previous = this.status;
        this.status = this.status.transitionTo(targetStatus);
        if (notes != null && !notes.isBlank()) {
            this.resolutionNotes = notes;
        }
        if (this.status == AnomalyStatus.IN_REVIEW && this.assignedTo == null) {
            this.assignedTo = actorUserId;
        }
        if (this.status == AnomalyStatus.CLOSED) {
            this.resolvedBy = actorUserId;
            this.resolvedAt = effectiveTime;
        }
        return previous;
    }

    public Long getId() {
        return id;
    }

    public String getTenantId() {
        return tenantId;
    }

    public String getRuleCode() {
        return ruleCode;
    }

    public AnomalySeverity getSeverity() {
        return severity;
    }

    public AnomalyStatus getStatus() {
        return status;
    }

    public Long getPrimaryRecordId() {
        return primaryRecordId;
    }

    public Long getSecondaryRecordId() {
        return secondaryRecordId;
    }

    public String getCuit() {
        return cuit;
    }

    public LocalDate getIssueDate() {
        return issueDate;
    }

    public BigDecimal getExpectedAmount() {
        return expectedAmount;
    }

    public BigDecimal getActualAmount() {
        return actualAmount;
    }

    public BigDecimal getVarianceAmount() {
        return varianceAmount;
    }

    public String getDescription() {
        return description;
    }

    public String getResolutionNotes() {
        return resolutionNotes;
    }

    public Long getAssignedTo() {
        return assignedTo;
    }

    public Long getResolvedBy() {
        return resolvedBy;
    }

    public Instant getResolvedAt() {
        return resolvedAt;
    }

    public long getVersion() {
        return version;
    }
}
