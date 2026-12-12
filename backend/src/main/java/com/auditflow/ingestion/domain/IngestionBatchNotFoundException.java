package com.auditflow.ingestion.domain;

import com.auditflow.shared.domain.DomainException;
import org.springframework.http.HttpStatus;

/**
 * Raised when an ingestion batch cannot be found for the requested identifier.
 */
public class IngestionBatchNotFoundException extends DomainException {

    public IngestionBatchNotFoundException(Long batchId) {
        super(
                "INGESTION_BATCH_NOT_FOUND",
                "No se encontró el lote de ingesta con id " + batchId + ".",
                HttpStatus.NOT_FOUND
        );
    }
}
