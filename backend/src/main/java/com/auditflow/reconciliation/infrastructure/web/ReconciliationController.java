package com.auditflow.reconciliation.infrastructure.web;

import com.auditflow.identity.application.AuthenticatedContextResolver;
import com.auditflow.identity.application.AuthenticatedUser;
import com.auditflow.reconciliation.application.AnomalyResponse;
import com.auditflow.reconciliation.application.AnomalyWorkflowService;
import com.auditflow.reconciliation.application.ReconciliationEngine;
import com.auditflow.reconciliation.application.ReconciliationRunResponse;
import com.auditflow.reconciliation.application.TransitionAnomalyRequest;
import com.auditflow.reconciliation.domain.AnomalySeverity;
import com.auditflow.reconciliation.domain.AnomalyStatus;
import com.auditflow.shared.domain.PageResponse;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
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
 * Operational tenant and actor context are strictly derived from the authenticated principal.
 */
@RestController
@RequestMapping("/api/v1/reconciliations")
public class ReconciliationController {

    private final ReconciliationEngine reconciliationEngine;
    private final AnomalyWorkflowService anomalyWorkflowService;
    private final AuthenticatedContextResolver contextResolver;

    public ReconciliationController(
            ReconciliationEngine reconciliationEngine,
            AnomalyWorkflowService anomalyWorkflowService,
            AuthenticatedContextResolver contextResolver
    ) {
        this.reconciliationEngine = reconciliationEngine;
        this.anomalyWorkflowService = anomalyWorkflowService;
        this.contextResolver = contextResolver;
    }

    @PostMapping("/run")
    @PreAuthorize("hasAnyRole('ANALYST', 'SUPERVISOR', 'ADMIN')")
    public ResponseEntity<ReconciliationRunResponse> runReconciliation(
            @RequestParam(required = false) String tenantId,
            @RequestParam(required = false) Long batchId,
            Authentication authentication
    ) {
        AuthenticatedUser currentUser = contextResolver.requireCurrentUser(authentication);
        String effectiveTenantId = contextResolver.resolveTenantId(tenantId, currentUser);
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
            Authentication authentication
    ) {
        AuthenticatedUser currentUser = contextResolver.requireCurrentUser(authentication);
        String effectiveTenantId = contextResolver.resolveTenantId(tenantId, currentUser);
        return ResponseEntity.ok(anomalyWorkflowService.listAnomalies(effectiveTenantId, status, severity, page, size));
    }

    @GetMapping("/anomalies/{id}")
    @PreAuthorize("hasAnyRole('ANALYST', 'SUPERVISOR', 'ADMIN')")
    public ResponseEntity<AnomalyResponse> getAnomaly(
            @PathVariable Long id,
            @RequestParam(required = false) String tenantId,
            Authentication authentication
    ) {
        AuthenticatedUser currentUser = contextResolver.requireCurrentUser(authentication);
        String effectiveTenantId = contextResolver.resolveTenantId(tenantId, currentUser);
        return ResponseEntity.ok(anomalyWorkflowService.getAnomaly(id, effectiveTenantId));
    }

    @PatchMapping("/anomalies/{id}/status")
    @PreAuthorize("hasAnyRole('ANALYST', 'SUPERVISOR', 'ADMIN')")
    public ResponseEntity<AnomalyResponse> transitionAnomalyStatus(
            @PathVariable Long id,
            @Valid @RequestBody TransitionAnomalyRequest request,
            Authentication authentication
    ) {
        AuthenticatedUser currentUser = contextResolver.requireCurrentUser(authentication);
        return ResponseEntity.ok(anomalyWorkflowService.transitionStatus(id, request, currentUser));
    }
}
