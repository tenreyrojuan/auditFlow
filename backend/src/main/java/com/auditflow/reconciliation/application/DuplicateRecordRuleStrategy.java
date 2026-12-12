package com.auditflow.reconciliation.application;

import com.auditflow.reconciliation.domain.AnomalySeverity;
import com.auditflow.reconciliation.domain.ReconciliationRuleStrategy;
import com.auditflow.reconciliation.infrastructure.persistence.ReconciliationJdbcRepository;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

/**
 * Detects duplicate financial records sharing CUIT, amount, source type, and reference number.
 */
@Component
public class DuplicateRecordRuleStrategy implements ReconciliationRuleStrategy {

    public static final String RULE_CODE = "DUPLICATE_RECORD";

    private final ReconciliationJdbcRepository jdbcRepository;

    public DuplicateRecordRuleStrategy(ReconciliationJdbcRepository jdbcRepository) {
        this.jdbcRepository = jdbcRepository;
    }

    @Override
    public String ruleCode() {
        return RULE_CODE;
    }

    @Override
    public List<DetectedFinding> evaluate(String tenantId, Long batchId) {
        return jdbcRepository.findDuplicateRecords(tenantId, batchId).stream()
                .map(candidate -> {
                    BigDecimal amount = candidate.amount().setScale(4, RoundingMode.HALF_EVEN);
                    BigDecimal duplicatedTotal = amount.multiply(BigDecimal.TWO).setScale(4, RoundingMode.HALF_EVEN);
                    String description = "Registro duplicado sospechoso en " + candidate.sourceType()
                            + " para CUIT " + candidate.cuit()
                            + " (referencia " + candidate.referenceNumber() + ") por monto " + amount + ".";

                    return new DetectedFinding(
                            RULE_CODE,
                            AnomalySeverity.HIGH,
                            candidate.primaryRecordId(),
                            candidate.secondaryRecordId(),
                            candidate.cuit(),
                            candidate.issueDate(),
                            amount,
                            duplicatedTotal,
                            amount,
                            description
                    );
                })
                .toList();
    }
}
