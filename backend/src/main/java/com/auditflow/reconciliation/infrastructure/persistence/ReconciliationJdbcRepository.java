package com.auditflow.reconciliation.infrastructure.persistence;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Native SQL / JDBC read & heavy cross-matching repository (CQRS query/reconciliation side).
 * Uses composite indexes on financial_records without loading JPA entities into memory.
 */
@Repository
public class ReconciliationJdbcRepository {

    private static final int RECONCILIATION_LOCK_TIMEOUT_SECONDS = 10;

    private final NamedParameterJdbcTemplate jdbcTemplate;

    public ReconciliationJdbcRepository(NamedParameterJdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    /**
     * Acquires a MySQL session-scoped advisory lock per tenant to serialize concurrent reconciliation runs.
     */
    public boolean acquireReconciliationLock(String tenantId) {
        String lockName = buildLockName(tenantId);
        Integer result = jdbcTemplate.queryForObject(
                "SELECT GET_LOCK(:lockName, :timeoutSeconds)",
                new MapSqlParameterSource()
                        .addValue("lockName", lockName)
                        .addValue("timeoutSeconds", RECONCILIATION_LOCK_TIMEOUT_SECONDS),
                Integer.class
        );
        return Integer.valueOf(1).equals(result);
    }

    /**
     * Releases the MySQL session-scoped advisory lock acquired for the tenant.
     */
    public void releaseReconciliationLock(String tenantId) {
        String lockName = buildLockName(tenantId);
        jdbcTemplate.queryForObject(
                "SELECT RELEASE_LOCK(:lockName)",
                new MapSqlParameterSource("lockName", lockName),
                Integer.class
        );
    }

    private static String buildLockName(String tenantId) {
        String raw = "auditflow_reconcile_" + tenantId;
        return raw.length() <= 64 ? raw : raw.substring(0, 64);
    }

    public record DuplicateRecordCandidate(
            Long primaryRecordId,
            Long secondaryRecordId,
            String sourceType,
            String cuit,
            LocalDate issueDate,
            BigDecimal amount,
            String referenceNumber
    ) {
    }

    public record UnmatchedCounterpartCandidate(
            Long primaryRecordId,
            String sourceType,
            String cuit,
            LocalDate issueDate,
            BigDecimal amount,
            String referenceNumber
    ) {
    }

    /**
     * Detects suspicious duplicate records within the same tenant and source_type
     * sharing identical CUIT, amount, and non-blank document/external reference number.
     */
    public List<DuplicateRecordCandidate> findDuplicateRecords(String tenantId, Long batchId) {
        StringBuilder sql = new StringBuilder("""
                SELECT
                    r1.id AS primary_record_id,
                    r2.id AS secondary_record_id,
                    r1.source_type,
                    r1.cuit,
                    r1.issue_date,
                    r1.amount,
                    COALESCE(NULLIF(TRIM(r1.document_number), ''), NULLIF(TRIM(r1.external_reference), '')) AS reference_number
                FROM financial_records r1
                INNER JOIN ingestion_batches b1
                    ON b1.id = r1.batch_id
                    AND b1.status = 'COMPLETED'
                    AND b1.deleted_at IS NULL
                INNER JOIN financial_records r2
                    ON r1.tenant_id = r2.tenant_id
                    AND r1.source_type = r2.source_type
                    AND r1.cuit = r2.cuit
                    AND r1.currency = r2.currency
                    AND r1.amount = r2.amount
                    AND COALESCE(NULLIF(TRIM(r1.document_number), ''), NULLIF(TRIM(r1.external_reference), ''))
                        = COALESCE(NULLIF(TRIM(r2.document_number), ''), NULLIF(TRIM(r2.external_reference), ''))
                    AND r1.id < r2.id
                INNER JOIN ingestion_batches b2
                    ON b2.id = r2.batch_id
                    AND b2.status = 'COMPLETED'
                    AND b2.deleted_at IS NULL
                WHERE r1.tenant_id = :tenantId
                  AND r1.deleted_at IS NULL
                  AND r2.deleted_at IS NULL
                  AND COALESCE(NULLIF(TRIM(r1.document_number), ''), NULLIF(TRIM(r1.external_reference), '')) IS NOT NULL
                """);

        MapSqlParameterSource params = new MapSqlParameterSource("tenantId", tenantId);
        if (batchId != null) {
            sql.append(" AND (r1.batch_id = :batchId OR r2.batch_id = :batchId)");
            params.addValue("batchId", batchId);
        }
        sql.append(" ORDER BY r1.issue_date ASC, r1.id ASC, r2.id ASC");

        return jdbcTemplate.query(sql.toString(), params, (rs, rowNum) -> new DuplicateRecordCandidate(
                rs.getLong("primary_record_id"),
                rs.getLong("secondary_record_id"),
                rs.getString("source_type"),
                rs.getString("cuit"),
                rs.getDate("issue_date").toLocalDate(),
                rs.getBigDecimal("amount"),
                rs.getString("reference_number")
        ));
    }

    /**
     * Detects AFIP_PURCHASES / AFIP_SALES records with no matching BANK_STATEMENT record
     * by CUIT and exact amount within a +/- dateWindowDays window around issue_date.
     */
    public List<UnmatchedCounterpartCandidate> findUnmatchedAfipRecords(
            String tenantId,
            Long batchId,
            int dateWindowDays
    ) {
        StringBuilder sql = new StringBuilder("""
                SELECT
                    afip.id AS primary_record_id,
                    afip.source_type,
                    afip.cuit,
                    afip.issue_date,
                    afip.amount,
                    COALESCE(NULLIF(TRIM(afip.document_number), ''), NULLIF(TRIM(afip.external_reference), '')) AS reference_number
                FROM financial_records afip
                INNER JOIN ingestion_batches b_afip
                    ON b_afip.id = afip.batch_id
                    AND b_afip.status = 'COMPLETED'
                    AND b_afip.deleted_at IS NULL
                WHERE afip.tenant_id = :tenantId
                  AND afip.deleted_at IS NULL
                  AND afip.source_type IN ('AFIP_PURCHASES', 'AFIP_SALES')
                """);

        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("tenantId", tenantId)
                .addValue("windowDays", dateWindowDays);

        if (batchId != null) {
            sql.append(" AND afip.batch_id = :batchId");
            params.addValue("batchId", batchId);
        }

        sql.append("""
                  AND NOT EXISTS (
                      SELECT 1
                      FROM financial_records bank
                      INNER JOIN ingestion_batches b_bank
                          ON b_bank.id = bank.batch_id
                          AND b_bank.status = 'COMPLETED'
                          AND b_bank.deleted_at IS NULL
                      WHERE bank.tenant_id = afip.tenant_id
                        AND bank.deleted_at IS NULL
                        AND bank.source_type = 'BANK_STATEMENT'
                        AND bank.cuit = afip.cuit
                        AND bank.currency = afip.currency
                        AND bank.issue_date BETWEEN DATE_SUB(afip.issue_date, INTERVAL :windowDays DAY)
                                                AND DATE_ADD(afip.issue_date, INTERVAL :windowDays DAY)
                        AND bank.amount = afip.amount
                  )
                ORDER BY afip.issue_date ASC, afip.id ASC
                """);

        return jdbcTemplate.query(sql.toString(), params, (rs, rowNum) -> new UnmatchedCounterpartCandidate(
                rs.getLong("primary_record_id"),
                rs.getString("source_type"),
                rs.getString("cuit"),
                rs.getDate("issue_date").toLocalDate(),
                rs.getBigDecimal("amount"),
                rs.getString("reference_number")
        ));
    }
}
