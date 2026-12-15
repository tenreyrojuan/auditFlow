package com.auditflow.reconciliation.application;

import com.auditflow.reconciliation.domain.AnomalySeverity;
import com.auditflow.reconciliation.domain.ReconciliationRuleStrategy;
import com.auditflow.reconciliation.infrastructure.persistence.ReconciliationJdbcRepository;
import com.auditflow.shared.domain.MoneyAmount;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Detects AFIP_PURCHASES / AFIP_SALES records that match a BANK_STATEMENT counterpart by CUIT,
 * currency, and +/- 3-day date window, but differ in monetary amount.
 */
@Component
public class AmountMismatchRuleStrategy implements ReconciliationRuleStrategy {

    public static final String RULE_CODE = "AMOUNT_MISMATCH";
    private static final int DATE_WINDOW_DAYS = 3;

    private static final BigDecimal ARS_CRITICAL_THRESHOLD = new BigDecimal("150000.0000");
    private static final BigDecimal ARS_HIGH_THRESHOLD = new BigDecimal("35000.0000");
    private static final BigDecimal ARS_MEDIUM_THRESHOLD = new BigDecimal("5000.0000");

    private static final BigDecimal FX_CRITICAL_THRESHOLD = new BigDecimal("1500.0000");
    private static final BigDecimal FX_HIGH_THRESHOLD = new BigDecimal("400.0000");
    private static final BigDecimal FX_MEDIUM_THRESHOLD = new BigDecimal("80.0000");

    private final ReconciliationJdbcRepository jdbcRepository;

    public AmountMismatchRuleStrategy(ReconciliationJdbcRepository jdbcRepository) {
        this.jdbcRepository = jdbcRepository;
    }

    @Override
    public String ruleCode() {
        return RULE_CODE;
    }

    @Override
    public List<DetectedFinding> evaluate(String tenantId, Long batchId) {
        List<ReconciliationJdbcRepository.AmountMismatchCandidate> candidates =
                jdbcRepository.findAmountMismatchRecords(tenantId, batchId, DATE_WINDOW_DAYS);

        List<DetectedFinding> findings = new ArrayList<>();
        Set<Long> matchedPrimaryIds = new HashSet<>();

        for (ReconciliationJdbcRepository.AmountMismatchCandidate candidate : candidates) {
            if (!matchedPrimaryIds.add(candidate.primaryRecordId())) {
                continue;
            }

            MoneyAmount expected = MoneyAmount.of(candidate.expectedAmount());
            MoneyAmount actual = MoneyAmount.of(candidate.actualAmount());
            MoneyAmount variance = MoneyAmount.of(actual.value().subtract(expected.value()));
            AnomalySeverity severity = classifySeverity(variance.value().abs(), candidate.currency());

            String refSuffix = candidate.referenceNumber() != null
                    ? " (ref. " + candidate.referenceNumber() + ")"
                    : "";
            String description = "Diferencia de importe en " + candidate.sourceType() + refSuffix
                    + " para CUIT " + candidate.cuit()
                    + ": comprobante " + expected + " " + candidate.currency()
                    + " vs. banco " + actual + " " + candidate.currency()
                    + " (desvío " + variance + ").";

            findings.add(new DetectedFinding(
                    RULE_CODE,
                    severity,
                    candidate.primaryRecordId(),
                    candidate.secondaryRecordId(),
                    candidate.cuit(),
                    candidate.issueDate(),
                    expected.value(),
                    actual.value(),
                    variance.value(),
                    description
            ));
        }

        return findings;
    }

    static AnomalySeverity classifySeverity(BigDecimal absVariance, String currency) {
        String normalizedCurrency = currency != null ? currency.trim().toUpperCase(Locale.ROOT) : "ARS";
        boolean foreignCurrency = "USD".equals(normalizedCurrency) || "EUR".equals(normalizedCurrency);

        BigDecimal criticalThreshold = foreignCurrency ? FX_CRITICAL_THRESHOLD : ARS_CRITICAL_THRESHOLD;
        BigDecimal highThreshold = foreignCurrency ? FX_HIGH_THRESHOLD : ARS_HIGH_THRESHOLD;
        BigDecimal mediumThreshold = foreignCurrency ? FX_MEDIUM_THRESHOLD : ARS_MEDIUM_THRESHOLD;

        if (absVariance.compareTo(criticalThreshold) >= 0) {
            return AnomalySeverity.CRITICAL;
        }
        if (absVariance.compareTo(highThreshold) >= 0) {
            return AnomalySeverity.HIGH;
        }
        if (absVariance.compareTo(mediumThreshold) >= 0) {
            return AnomalySeverity.MEDIUM;
        }
        return AnomalySeverity.LOW;
    }
}
