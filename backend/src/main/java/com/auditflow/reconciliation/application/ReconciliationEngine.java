package com.auditflow.reconciliation.application;

import com.auditflow.reconciliation.domain.ReconciliationAnomaly;
import com.auditflow.reconciliation.domain.ReconciliationRuleStrategy;
import com.auditflow.reconciliation.infrastructure.persistence.ReconciliationAnomalyJpaRepository;
import com.auditflow.reconciliation.infrastructure.persistence.ReconciliationJdbcRepository;
import com.auditflow.shared.domain.DomainException;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

/**
 * Orchestrates registered ReconciliationRuleStrategy beans and persists newly detected anomalies.
 * Uses a per-tenant MySQL advisory lock and DB-level deduplication to prevent duplicate anomalies
 * under concurrent executions or after an anomaly has been CLOSED.
 */
@Service
public class ReconciliationEngine {

    private final List<ReconciliationRuleStrategy> strategies;
    private final ReconciliationAnomalyJpaRepository anomalyRepository;
    private final ReconciliationJdbcRepository jdbcRepository;

    public ReconciliationEngine(
            List<ReconciliationRuleStrategy> strategies,
            ReconciliationAnomalyJpaRepository anomalyRepository,
            ReconciliationJdbcRepository jdbcRepository
    ) {
        this.strategies = List.copyOf(strategies);
        this.anomalyRepository = anomalyRepository;
        this.jdbcRepository = jdbcRepository;
    }

    public List<String> registeredRuleCodes() {
        return strategies.stream()
                .map(ReconciliationRuleStrategy::ruleCode)
                .toList();
    }

    @Transactional
    @PreAuthorize("hasAnyRole('ANALYST', 'SUPERVISOR', 'ADMIN')")
    public ReconciliationRunResponse run(String tenantId) {
        return run(tenantId, null);
    }

    @Transactional
    @PreAuthorize("hasAnyRole('ANALYST', 'SUPERVISOR', 'ADMIN')")
    public ReconciliationRunResponse run(String tenantId, Long batchId) {
        if (!jdbcRepository.acquireReconciliationLock(tenantId)) {
            throw new DomainException(
                    "RECONCILIATION_IN_PROGRESS",
                    "Ya existe una conciliación en ejecución para este espacio de trabajo. Intentá nuevamente en unos segundos.",
                    HttpStatus.CONFLICT
            );
        }

        try {
            int totalFindings = 0;
            int newAnomaliesCreated = 0;
            int skippedExisting = 0;

            for (ReconciliationRuleStrategy strategy : strategies) {
                List<ReconciliationRuleStrategy.DetectedFinding> findings = strategy.evaluate(tenantId, batchId);
                totalFindings += findings.size();

                for (ReconciliationRuleStrategy.DetectedFinding finding : findings) {
                    boolean alreadyRecorded = anomalyRepository.existsAnomalyForFinding(
                            tenantId,
                            finding.primaryRecordId(),
                            finding.secondaryRecordId(),
                            finding.ruleCode()
                    );

                    if (alreadyRecorded) {
                        skippedExisting++;
                        continue;
                    }

                    ReconciliationAnomaly anomaly = ReconciliationAnomaly.fromFinding(tenantId, finding);
                    anomalyRepository.save(anomaly);
                    newAnomaliesCreated++;
                }
            }

            return new ReconciliationRunResponse(
                    tenantId,
                    batchId,
                    registeredRuleCodes(),
                    totalFindings,
                    newAnomaliesCreated,
                    skippedExisting,
                    Instant.now()
            );
        } finally {
            jdbcRepository.releaseReconciliationLock(tenantId);
        }
    }
}
