package com.auditflow.audit.infrastructure.web;

import com.auditflow.audit.application.AuditLogResponse;
import com.auditflow.audit.application.AuditTrailService;
import com.auditflow.shared.domain.PageResponse;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Read-only REST controller for querying the immutable audit trail.
 * No PUT, PATCH, or DELETE endpoints are exposed.
 */
@RestController
@RequestMapping("/api/v1/audit-logs")
public class AuditController {

    private final AuditTrailService auditTrailService;

    public AuditController(AuditTrailService auditTrailService) {
        this.auditTrailService = auditTrailService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPERVISOR', 'ADMIN')")
    public PageResponse<AuditLogResponse> listAuditLogs(
            @RequestParam String tenantId,
            @RequestParam(required = false) String entityType,
            @RequestParam(required = false) Long entityId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return auditTrailService.findAuditLogs(tenantId, entityType, entityId, page, size);
    }
}
