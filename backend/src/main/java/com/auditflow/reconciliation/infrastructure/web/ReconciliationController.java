package com.auditflow.reconciliation.infrastructure.web;

import com.auditflow.identity.application.AuthenticatedUser;
import com.auditflow.identity.domain.UserRole;
import com.auditflow.reconciliation.application.AnomalyResponse;
import com.auditflow.reconciliation.application.AnomalyWorkflowService;
import com.auditflow.reconciliation.application.ReconciliationEngine;
import com.auditflow.reconciliation.application.ReconciliationRunResponse;
import com.auditflow.reconciliation.application.TransitionAnomalyRequest;
import com.auditflow.reconciliation.domain.AnomalySeverity;
import com.auditflow.reconciliation.domain.AnomalyStatus;
import com.auditflow.shared.domain.PageResponse;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints for running reconciliation rules and managing anomaly lifecycle transitions.
 */
@RestController
@RequestMapping("/api/v1/reconciliations")
public class ReconciliationController {

    private final ReconciliationEngine reconciliationEngine;
    private final AnomalyWorkflowService anomalyWorkflowService;

    public ReconciliationController(
            ReconciliationEngine reconciliationEngine,
            AnomalyWorkflowService anomalyWorkflowService
    ) {
        this.reconciliationEngine = reconciliationEngine;
        this.anomalyWorkflowService = anomalyWorkflowService;
    }

    @PostMapping("/run")
    @PreAuthorize("hasAnyRole('ANALYST', 'SUPERVISOR', 'ADMIN')")
    public ResponseEntity<ReconciliationRunResponse> runReconciliation(
            @RequestParam(required = false) String tenantId,
            @RequestParam(required = false) Long batchId,
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        String effectiveTenantId = resolveTenantId(tenantId, currentUser);
        return ResponseEntity.ok(reconciliationEngine.run(effectiveTenantId, batchId));
    }

    @GetMapping("/anomalies")
    @PreAuthorize("hasAnyRole('ANALYST', 'SUPERVISOR', 'ADMIN')")
    public ResponseEntity<PageResponse<AnomalyResponse>> listAnomalies(
            @RequestParam(required = false) String tenantId,
            @RequestParam(required = false) AnomalyStatus status,
            @RequestParam(required = false) AnomalySeverity severity,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        String effectiveTenantId = resolveTenantId(tenantId, currentUser);
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt", "id"));
        return ResponseEntity.ok(anomalyWorkflowService.listAnomalies(effectiveTenantId, status, severity, pageable));
    }

    @PatchMapping("/anomalies/{id}/status")
    @PreAuthorize("hasAnyRole('ANALYST', 'SUPERVISOR', 'ADMIN')")
    public ResponseEntity<AnomalyResponse> transitionAnomalyStatus(
            @PathVariable Long id,
            @Valid @RequestBody TransitionAnomalyRequest request,
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        return ResponseEntity.ok(anomalyWorkflowService.transitionStatus(id, request, currentUser));
    }

    private String resolveTenantId(String requestedTenantId, AuthenticatedUser currentUser) {
        if (requestedTenantId == null || requestedTenantId.isBlank()) {
            return currentUser.tenantId();
        }
        if (!requestedTenantId.equals(currentUser.tenantId()) && currentUser.role() != UserRole.ADMIN) {
            throw new AccessDeniedException("No tiene permisos para operar sobre otro tenant.");
        }
        return requestedTenantId;
    }
}
