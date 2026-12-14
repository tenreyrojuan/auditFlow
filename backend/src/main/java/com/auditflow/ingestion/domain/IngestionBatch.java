package com.auditflow.ingestion.domain;

import com.auditflow.shared.domain.BaseAuditEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Tracks uploaded financial files and enforces tenant-scoped SHA-256 idempotency via UNIQUE(tenant_id, active_file_hash).
 */
@Entity
@Table(name = "ingestion_batches")
public class IngestionBatch extends BaseAuditEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "tenant_id", nullable = false, length = 64)
    private String tenantId;

    @Enumerated(EnumType.STRING)
    @Column(name = "source_type", nullable = false, length = 40)
    private SourceType sourceType;

    @Column(name = "original_filename", nullable = false, length = 255)
    private String originalFilename;

    @Column(name = "file_hash", nullable = false, length = 64, columnDefinition = "CHAR(64)")
    private String fileHash;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    private IngestionStatus status = IngestionStatus.PENDING;

    @Column(name = "total_rows", nullable = false)
    private int totalRows;

    @Column(name = "processed_rows", nullable = false)
    private int processedRows;

    @Column(name = "failed_rows", nullable = false)
    private int failedRows;

    @Column(name = "error_summary", length = 500)
    private String errorSummary;

    @Column(name = "uploaded_by", nullable = false)
    private Long uploadedBy;

    protected IngestionBatch() {
        // Required by JPA
    }

    public IngestionBatch(
            String tenantId,
            SourceType sourceType,
            String originalFilename,
            String fileHash,
            Long uploadedBy
    ) {
        this.tenantId = tenantId;
        this.sourceType = sourceType;
        this.originalFilename = originalFilename;
        this.fileHash = fileHash;
        this.uploadedBy = uploadedBy;
        this.status = IngestionStatus.PENDING;
    }

    public Long getId() {
        return id;
    }

    public String getTenantId() {
        return tenantId;
    }

    public SourceType getSourceType() {
        return sourceType;
    }

    public String getOriginalFilename() {
        return originalFilename;
    }

    public String getFileHash() {
        return fileHash;
    }

    public IngestionStatus getStatus() {
        return status;
    }

    public int getTotalRows() {
        return totalRows;
    }

    public int getProcessedRows() {
        return processedRows;
    }

    public int getFailedRows() {
        return failedRows;
    }

    public String getErrorSummary() {
        return errorSummary;
    }

    public Long getUploadedBy() {
        return uploadedBy;
    }

    public void markProcessing() {
        this.status = IngestionStatus.PROCESSING;
        this.errorSummary = null;
    }

    public void markCompleted(int totalRows, int processedRows, int failedRows) {
        this.status = IngestionStatus.COMPLETED;
        this.totalRows = totalRows;
        this.processedRows = processedRows;
        this.failedRows = failedRows;
        this.errorSummary = null;
    }

    public void markFailed(int totalRows, int processedRows, int failedRows, String errorSummary) {
        this.status = IngestionStatus.FAILED;
        this.totalRows = totalRows;
        this.processedRows = processedRows;
        this.failedRows = failedRows;
        this.errorSummary = truncateErrorSummary(errorSummary);
    }

    private static String truncateErrorSummary(String errorSummary) {
        if (errorSummary == null || errorSummary.isBlank()) {
            return "Error desconocido durante el procesamiento del lote.";
        }
        return errorSummary.length() <= 500 ? errorSummary : errorSummary.substring(0, 500);
    }
}
