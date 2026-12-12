package com.auditflow.ingestion.domain;

import com.auditflow.shared.domain.DomainException;
import org.springframework.http.HttpStatus;

/**
 * Raised when an uploaded file's SHA-256 hash matches an existing ingestion batch.
 */
public class DuplicateIngestionFileException extends DomainException {

    public DuplicateIngestionFileException(String fileHash) {
        super(
                "DUPLICATE_INGESTION_FILE",
                "El archivo ya fue ingerido previamente (SHA-256 duplicado: " + fileHash + ").",
                HttpStatus.CONFLICT
        );
    }
}
