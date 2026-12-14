package com.auditflow.shared.domain;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Objects;

/**
 * Immutable Value Object representing a monetary amount normalized to scale 4 with HALF_EVEN rounding,
 * matching MySQL DECIMAL(19,4) financial precision rules.
 */
public record MoneyAmount(BigDecimal value) {

    public static final int SCALE = 4;
    public static final RoundingMode ROUNDING_MODE = RoundingMode.HALF_EVEN;
    public static final MoneyAmount ZERO = new MoneyAmount(BigDecimal.ZERO);

    public MoneyAmount {
        Objects.requireNonNull(value, "El monto monetario es obligatorio.");
        value = value.setScale(SCALE, ROUNDING_MODE);
    }

    public static MoneyAmount of(BigDecimal rawValue) {
        return new MoneyAmount(rawValue);
    }

    public static MoneyAmount parse(String rawAmount) {
        if (rawAmount == null || rawAmount.isBlank()) {
            throw new IllegalArgumentException("El monto monetario es obligatorio.");
        }
        try {
            return new MoneyAmount(new BigDecimal(rawAmount.trim()));
        } catch (NumberFormatException ex) {
            throw new IllegalArgumentException("Monto inválido: " + rawAmount, ex);
        }
    }

    public MoneyAmount multiply(BigDecimal factor) {
        Objects.requireNonNull(factor, "El factor de multiplicación es obligatorio.");
        return new MoneyAmount(value.multiply(factor));
    }

    public String toPlainString() {
        return value.toPlainString();
    }

    @Override
    public String toString() {
        return value.toPlainString();
    }
}
