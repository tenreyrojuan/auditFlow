package com.auditflow.ingestion.infrastructure.batch;

import com.auditflow.ingestion.domain.SourceType;
import com.auditflow.shared.application.HashUtils;
import com.auditflow.shared.domain.MoneyAmount;
import org.springframework.batch.item.ItemProcessor;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.Locale;

/**
 * Validates mandatory CSV fields, enforces MoneyAmount(scale=4, HALF_EVEN) precision,
 * and computes deterministic row hashes for financial_records.
 */
public class FinancialRecordItemProcessor implements ItemProcessor<CsvFinancialRow, FinancialRecordBatchItem> {

    private static final String DEFAULT_CURRENCY = "ARS";

    private final Long batchId;
    private final String tenantId;
    private final SourceType sourceType;

    public FinancialRecordItemProcessor(Long batchId, String tenantId, String sourceType) {
        this.batchId = batchId;
        this.tenantId = tenantId;
        this.sourceType = SourceType.valueOf(sourceType);
    }

    @Override
    public FinancialRecordBatchItem process(CsvFinancialRow row) {
        String cuit = requireNonBlank(row.cuit(), "cuit");
        if (cuit.length() > 20) {
            throw new IllegalArgumentException("El campo cuit supera los 20 caracteres permitidos.");
        }

        LocalDate issueDate = parseIssueDate(requireNonBlank(row.issueDate(), "issue_date"));
        MoneyAmount amount = MoneyAmount.parse(requireNonBlank(row.amount(), "amount"));
        String currency = normalizeCurrency(row.currency());
        String referenceNumber = normalizeNullable(row.referenceNumber(), 128);
        String documentNumber = normalizeNullable(row.referenceNumber(), 64);
        String description = normalizeNullable(row.description(), 200);

        String rowHash = HashUtils.sha256Hex(String.join("|",
                tenantId,
                String.valueOf(batchId),
                sourceType.name(),
                cuit,
                issueDate.toString(),
                amount.toPlainString(),
                currency,
                referenceNumber != null ? referenceNumber : "",
                description != null ? description : ""
        ));

        return new FinancialRecordBatchItem(
                tenantId,
                batchId,
                sourceType.name(),
                sourceType.defaultRecordType(),
                cuit,
                description,
                documentNumber,
                issueDate,
                currency,
                amount.value(),
                MoneyAmount.ZERO.value(),
                amount.value(),
                referenceNumber,
                rowHash
        );
    }

    private static String requireNonBlank(String value, String fieldName) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("El campo obligatorio '" + fieldName + "' está vacío.");
        }
        return value.trim();
    }

    private static LocalDate parseIssueDate(String rawDate) {
        try {
            return LocalDate.parse(rawDate);
        } catch (DateTimeParseException ex) {
            throw new IllegalArgumentException("Fecha inválida en issue_date (formato esperado YYYY-MM-DD): " + rawDate, ex);
        }
    }

    private static String normalizeCurrency(String rawCurrency) {
        if (rawCurrency == null || rawCurrency.isBlank()) {
            return DEFAULT_CURRENCY;
        }
        String normalized = rawCurrency.trim().toUpperCase(Locale.ROOT);
        if (normalized.length() != 3) {
            throw new IllegalArgumentException("La moneda debe tener exactamente 3 caracteres ISO-4217: " + normalized);
        }
        return normalized;
    }

    private static String normalizeNullable(String value, int maxLength) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.length() <= maxLength ? trimmed : trimmed.substring(0, maxLength);
    }
}
