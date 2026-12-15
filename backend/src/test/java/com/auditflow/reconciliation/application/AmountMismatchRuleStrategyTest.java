package com.auditflow.reconciliation.application;

import com.auditflow.reconciliation.domain.AnomalySeverity;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

class AmountMismatchRuleStrategyTest {

    @Test
    void classifiesArsVarianceSeveritiesAcrossAllFourTiers() {
        assertThat(AmountMismatchRuleStrategy.classifySeverity(new BigDecimal("1850.0000"), "ARS"))
                .isEqualTo(AnomalySeverity.LOW);
        assertThat(AmountMismatchRuleStrategy.classifySeverity(new BigDecimal("14250.0000"), "ARS"))
                .isEqualTo(AnomalySeverity.MEDIUM);
        assertThat(AmountMismatchRuleStrategy.classifySeverity(new BigDecimal("54800.0000"), "ARS"))
                .isEqualTo(AnomalySeverity.HIGH);
        assertThat(AmountMismatchRuleStrategy.classifySeverity(new BigDecimal("215000.0000"), "ARS"))
                .isEqualTo(AnomalySeverity.CRITICAL);
    }

    @Test
    void classifiesForeignCurrencyVarianceSeverities() {
        assertThat(AmountMismatchRuleStrategy.classifySeverity(new BigDecimal("25.0000"), "USD"))
                .isEqualTo(AnomalySeverity.LOW);
        assertThat(AmountMismatchRuleStrategy.classifySeverity(new BigDecimal("120.0000"), "USD"))
                .isEqualTo(AnomalySeverity.MEDIUM);
        assertThat(AmountMismatchRuleStrategy.classifySeverity(new BigDecimal("500.0000"), "EUR"))
                .isEqualTo(AnomalySeverity.HIGH);
        assertThat(AmountMismatchRuleStrategy.classifySeverity(new BigDecimal("2000.0000"), "USD"))
                .isEqualTo(AnomalySeverity.CRITICAL);
    }
}
