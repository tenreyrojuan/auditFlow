package com.auditflow.reconciliation.application;

import java.time.Instant;
import java.util.List;

/**
 * Summary response returned after executing the reconciliation engine for a tenant.
 */
public record ReconciliationRunResponse(
        String tenantId,
        Long batchId,
        List<String> executedRules,
        int totalFindings,
        int newAnomaliesCreated,
        int skippedExisting,
        Instant executedAt
) {
}
