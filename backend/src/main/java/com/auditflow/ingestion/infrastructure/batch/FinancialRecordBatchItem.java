package com.auditflow.ingestion.infrastructure.batch;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Validated, normalized financial record ready for bulk JDBC insertion into financial_records.
 */
public record FinancialRecordBatchItem(
        String tenantId,
        Long batchId,
        String sourceType,
        String recordType,
        String cuit,
        String counterpartyName,
        String documentNumber,
        LocalDate issueDate,
        String currency,
        BigDecimal netAmount,
        BigDecimal taxAmount,
        BigDecimal amount,
        String externalReference,
        String rowHash
) {
}
