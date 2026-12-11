package com.auditflow.shared.domain;

import org.springframework.http.HttpStatus;

/**
 * Base unchecked exception for business rule violations, mapped to RFC 7807 ProblemDetail.
 */
public class DomainException extends RuntimeException {

    private final String code;
    private final HttpStatus status;

    public DomainException(String code, String message, HttpStatus status) {
        super(message);
        this.code = code;
        this.status = status;
    }

    public String getCode() {
        return code;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
