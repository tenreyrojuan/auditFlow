package com.auditflow.audit.infrastructure.web;

import com.auditflow.shared.domain.DomainException;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Audit trail HTTP skeleton (Phase 1).
 */
@RestController
@RequestMapping("/api/v1/audit-logs")
public class AuditController {

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPERVISOR', 'ADMIN')")
    public void listAuditLogs() {
        throw new DomainException(
                "NOT_IMPLEMENTED",
                "Consulta de auditoría pendiente de implementación en Fase 1.",
                HttpStatus.NOT_IMPLEMENTED
        );
    }
}
