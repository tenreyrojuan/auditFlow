package com.auditflow.ingestion.application;

import com.auditflow.ingestion.domain.SourceType;
import com.auditflow.shared.domain.PageResponse;

/**
 * Application port for idempotent CSV ingestion and batch status queries.
 */
public interface IngestionUseCase {

    record UploadCsvCommand(
            String tenantId,
            SourceType sourceType,
            String originalFilename,
            byte[] fileContent,
            Long uploadedByUserId,
            String authenticatedUsername
    ) {
    }

    IngestionBatchResponse uploadAndProcess(UploadCsvCommand command);

    PageResponse<IngestionBatchResponse> listBatches(String tenantId, int page, int size);

    IngestionBatchResponse getBatch(Long id, String tenantId);
}
