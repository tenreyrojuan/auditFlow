package com.auditflow.ingestion.application;

import com.auditflow.ingestion.domain.SourceType;

/**
 * Application port for starting idempotent file ingestion jobs (Phase 2).
 */
public interface IngestionUseCase {

    record RegisterBatchCommand(
            String tenantId,
            SourceType sourceType,
            String originalFilename,
            String fileHash,
            Long uploadedByUserId
    ) {
    }

    Long registerAndLaunch(RegisterBatchCommand command);
}
