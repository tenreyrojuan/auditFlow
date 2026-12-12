package com.auditflow.reconciliation.application;

import com.auditflow.reconciliation.domain.ReconciliationAnomaly;
import com.auditflow.reconciliation.domain.ReconciliationRuleStrategy;
import com.auditflow.reconciliation.infrastructure.persistence.ReconciliationAnomalyJpaRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

/**
 * Orchestrates registered ReconciliationRuleStrategy beans and persists newly detected anomalies.
 */
@Service
public class ReconciliationEngine {

    private final List<ReconciliationRuleStrategy> strategies;
    private final ReconciliationAnomalyJpaRepository anomalyRepository;

    public ReconciliationEngine(
            List<ReconciliationRuleStrategy> strategies,
            ReconciliationAnomalyJpaRepository anomalyRepository
    ) {
        this.strategies = List.copyOf(strategies);
        this.anomalyRepository = anomalyRepository;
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
        int totalFindings = 0;
        int newAnomaliesCreated = 0;
        int skippedExisting = 0;

        for (ReconciliationRuleStrategy strategy : strategies) {
            List<ReconciliationRuleStrategy.DetectedFinding> findings = strategy.evaluate(tenantId, batchId);
            totalFindings += findings.size();

            for (ReconciliationRuleStrategy.DetectedFinding finding : findings) {
                boolean alreadyOpen = anomalyRepository.existsOpenAnomaly(
                        tenantId,
                        finding.primaryRecordId(),
                        finding.ruleCode()
                );

                if (alreadyOpen) {
                    skippedExisting++;
                    continue;
                }

                ReconciliationAnomaly anomaly = new ReconciliationAnomaly(
                        tenantId,
                        finding.ruleCode(),
                        finding.severity(),
                        finding.primaryRecordId(),
                        finding.secondaryRecordId(),
                        finding.cuit(),
                        finding.issueDate(),
                        finding.expectedAmount(),
                        finding.actualAmount(),
                        finding.varianceAmount(),
                        finding.description()
                );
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
    }
}
