package com.auditflow.ingestion.infrastructure.batch;

/**
 * Raw CSV row parsed by FlatFileItemReader before financial normalization.
 */
public record CsvFinancialRow(
        String cuit,
        String issueDate,
        String amount,
        String currency,
        String referenceNumber,
        String description
) {
}
