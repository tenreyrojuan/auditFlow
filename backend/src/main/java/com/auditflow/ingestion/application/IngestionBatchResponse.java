package com.auditflow.ingestion.application;

import com.auditflow.ingestion.domain.IngestionBatch;
import com.auditflow.ingestion.domain.IngestionStatus;
import com.auditflow.ingestion.domain.SourceType;

import java.time.Instant;

/**
 * API response contract for an ingestion batch.
 */
public record IngestionBatchResponse(
        Long id,
        String tenantId,
        SourceType sourceType,
        String originalFilename,
        String fileHash,
        IngestionStatus status,
        int totalRows,
        int processedRows,
        int failedRows,
        String errorSummary,
        Long uploadedBy,
        Instant createdAt,
        Instant updatedAt
) {

    public static IngestionBatchResponse from(IngestionBatch batch) {
        return new IngestionBatchResponse(
                batch.getId(),
                batch.getTenantId(),
                batch.getSourceType(),
                batch.getOriginalFilename(),
                batch.getFileHash(),
                batch.getStatus(),
                batch.getTotalRows(),
                batch.getProcessedRows(),
                batch.getFailedRows(),
                batch.getErrorSummary(),
                batch.getUploadedBy(),
                batch.getCreatedAt(),
                batch.getUpdatedAt()
        );
    }
}
