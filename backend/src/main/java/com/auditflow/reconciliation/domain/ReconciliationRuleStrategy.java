package com.auditflow.reconciliation.domain;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Strategy Pattern contract for pluggable financial reconciliation and anomaly detection rules.
 */
public interface ReconciliationRuleStrategy {

    record DetectedFinding(
            String ruleCode,
            AnomalySeverity severity,
            Long primaryRecordId,
            Long secondaryRecordId,
            String cuit,
            LocalDate issueDate,
            BigDecimal expectedAmount,
            BigDecimal actualAmount,
            BigDecimal varianceAmount,
            String description
    ) {
    }

    String ruleCode();

    List<DetectedFinding> evaluate(String tenantId, Long batchId);
}
