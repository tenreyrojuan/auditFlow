package com.auditflow.ingestion.domain;

import com.auditflow.shared.domain.DomainException;
import org.springframework.http.HttpStatus;

/**
 * Raised when an uploaded CSV file fails structural or content validation.
 */
public class InvalidIngestionFileException extends DomainException {

    public InvalidIngestionFileException(String message) {
        super("INVALID_INGESTION_FILE", message, HttpStatus.BAD_REQUEST);
    }
}
