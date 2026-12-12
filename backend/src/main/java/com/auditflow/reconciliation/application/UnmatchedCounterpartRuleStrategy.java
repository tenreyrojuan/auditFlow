package com.auditflow.reconciliation.application;

import com.auditflow.reconciliation.domain.AnomalySeverity;
import com.auditflow.reconciliation.domain.ReconciliationRuleStrategy;
import com.auditflow.reconciliation.infrastructure.persistence.ReconciliationJdbcRepository;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

/**
 * Detects AFIP_PURCHASES / AFIP_SALES records lacking a matching BANK_STATEMENT counterpart
 * by CUIT and amount within a +/- 3-day window around issue_date.
 */
@Component
public class UnmatchedCounterpartRuleStrategy implements ReconciliationRuleStrategy {

    public static final String RULE_CODE = "UNMATCHED_COUNTERPART";
    private static final int DATE_WINDOW_DAYS = 3;
    private static final BigDecimal ZERO_AMOUNT = BigDecimal.ZERO.setScale(4, RoundingMode.HALF_EVEN);

    private final ReconciliationJdbcRepository jdbcRepository;

    public UnmatchedCounterpartRuleStrategy(ReconciliationJdbcRepository jdbcRepository) {
        this.jdbcRepository = jdbcRepository;
    }

    @Override
    public String ruleCode() {
        return RULE_CODE;
    }

    @Override
    public List<DetectedFinding> evaluate(String tenantId, Long batchId) {
        return jdbcRepository.findUnmatchedAfipRecords(tenantId, batchId, DATE_WINDOW_DAYS).stream()
                .map(candidate -> {
                    BigDecimal amount = candidate.amount().setScale(4, RoundingMode.HALF_EVEN);
                    String refSuffix = candidate.referenceNumber() != null
                            ? " (ref. " + candidate.referenceNumber() + ")"
                            : "";
                    String description = "Comprobante " + candidate.sourceType() + refSuffix
                            + " sin contrapartida bancaria (±" + DATE_WINDOW_DAYS + " días)"
                            + " para CUIT " + candidate.cuit() + " por monto " + amount + ".";

                    return new DetectedFinding(
                            RULE_CODE,
                            AnomalySeverity.MEDIUM,
                            candidate.primaryRecordId(),
                            null,
                            candidate.cuit(),
                            candidate.issueDate(),
                            amount,
                            ZERO_AMOUNT,
                            amount,
                            description
                    );
                })
                .toList();
    }
}
