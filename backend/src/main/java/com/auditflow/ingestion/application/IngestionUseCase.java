package com.auditflow.ingestion.application;

import com.auditflow.ingestion.domain.CsvFilename;
import com.auditflow.ingestion.domain.InvalidIngestionFileException;
import com.auditflow.ingestion.domain.SourceType;
import com.auditflow.shared.domain.PageResponse;

/**
 * Application port for idempotent CSV ingestion and batch status queries.
 */
public interface IngestionUseCase {

    record UploadCsvCommand(
            String tenantId,
            SourceType sourceType,
            CsvFilename filename,
            byte[] fileContent,
            Long uploadedByUserId
    ) {
        public UploadCsvCommand {
            if (fileContent == null || fileContent.length == 0) {
                throw new InvalidIngestionFileException("El archivo CSV es obligatorio y no puede estar vacío.");
            }
            if (tenantId == null || tenantId.isBlank()) {
                throw new InvalidIngestionFileException("El identificador de tenant (tenantId) es obligatorio.");
            }
            if (sourceType == null) {
                throw new InvalidIngestionFileException("El tipo de fuente (sourceType) es obligatorio.");
            }
            if (filename == null) {
                throw new InvalidIngestionFileException("El nombre del archivo original es obligatorio.");
            }
            if (uploadedByUserId == null) {
                throw new InvalidIngestionFileException("El identificador del usuario es obligatorio.");
            }
            tenantId = tenantId.trim();
        }
    }

    IngestionBatchResponse uploadAndProcess(UploadCsvCommand command);

    PageResponse<IngestionBatchResponse> listBatches(String tenantId, int page, int size);

    IngestionBatchResponse getBatch(Long id, String tenantId);
}
