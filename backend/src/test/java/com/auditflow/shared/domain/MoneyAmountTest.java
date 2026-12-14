package com.auditflow.shared.domain;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class MoneyAmountTest {

    @Test
    void normalizesToScaleFourWithHalfEvenRounding() {
        assertThat(MoneyAmount.ZERO.toPlainString()).isEqualTo("0.0000");
        assertThat(MoneyAmount.of(new BigDecimal("2500.75")).toPlainString()).isEqualTo("2500.7500");
        assertThat(MoneyAmount.of(new BigDecimal("10.00005")).toPlainString()).isEqualTo("10.0000");
        assertThat(MoneyAmount.of(new BigDecimal("10.00015")).toPlainString()).isEqualTo("10.0002");
    }

    @Test
    void parsesTrimmedStringsAndMultipliesPreservingScale() {
        MoneyAmount parsed = MoneyAmount.parse("  125.50 ");
        assertThat(parsed.toPlainString()).isEqualTo("125.5000");
        assertThat(parsed.multiply(BigDecimal.TWO).toPlainString()).isEqualTo("251.0000");
    }

    @Test
    void rejectsNullBlankOrMalformedAmounts() {
        assertThatThrownBy(() -> MoneyAmount.of(null)).isInstanceOf(NullPointerException.class);
        assertThatThrownBy(() -> MoneyAmount.parse("   ")).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> MoneyAmount.parse("not-a-number")).isInstanceOf(IllegalArgumentException.class);
    }
}
