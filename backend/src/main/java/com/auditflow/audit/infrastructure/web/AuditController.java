package com.auditflow.audit.infrastructure.web;

import com.auditflow.audit.application.AuditLogResponse;
import com.auditflow.audit.application.AuditTrailService;
import com.auditflow.identity.application.AuthenticatedContextResolver;
import com.auditflow.identity.application.AuthenticatedUser;
import com.auditflow.shared.domain.PageResponse;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Read-only REST controller for querying the immutable audit trail.
 * No PUT, PATCH, or DELETE endpoints are exposed.
 * Tenant scope is strictly derived from the authenticated principal.
 */
@RestController
@RequestMapping("/api/v1/audit-logs")
public class AuditController {

    private final AuditTrailService auditTrailService;
    private final AuthenticatedContextResolver contextResolver;

    public AuditController(
            AuditTrailService auditTrailService,
            AuthenticatedContextResolver contextResolver
    ) {
        this.auditTrailService = auditTrailService;
        this.contextResolver = contextResolver;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPERVISOR', 'ADMIN')")
    public PageResponse<AuditLogResponse> listAuditLogs(
            @RequestParam(required = false) String tenantId,
            @RequestParam(required = false) String entityType,
            @RequestParam(required = false) Long entityId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Authentication authentication
    ) {
        AuthenticatedUser currentUser = contextResolver.requireCurrentUser(authentication);
        String effectiveTenantId = contextResolver.resolveTenantId(tenantId, currentUser);
        return auditTrailService.findAuditLogs(effectiveTenantId, entityType, entityId, page, size);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPERVISOR', 'ADMIN')")
    public AuditLogResponse getAuditLog(
            @PathVariable Long id,
            @RequestParam(required = false) String tenantId,
            Authentication authentication
    ) {
        AuthenticatedUser currentUser = contextResolver.requireCurrentUser(authentication);
        String effectiveTenantId = contextResolver.resolveTenantId(tenantId, currentUser);
        return auditTrailService.getAuditLog(id, effectiveTenantId);
    }
}
