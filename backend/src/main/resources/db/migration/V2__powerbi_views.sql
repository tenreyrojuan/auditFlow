-- =============================================================================
-- V2__powerbi_views.sql
-- Read-only analytical views for Power BI consumption.
-- Designed to leverage composite indexes and exclude soft-deleted rows without
-- exposing sensitive credential fields or locking OLTP writes.
-- =============================================================================

CREATE OR REPLACE VIEW vw_pbi_reconciliation_summary AS
SELECT
    a.tenant_id,
    DATE_FORMAT(a.issue_date, '%Y-%m')                 AS period_month,
    a.rule_code,
    a.severity,
    a.status,
    COUNT(a.id)                                        AS anomaly_count,
    CAST(SUM(a.expected_amount) AS DECIMAL(19,4))      AS total_expected_amount,
    CAST(SUM(a.actual_amount) AS DECIMAL(19,4))        AS total_actual_amount,
    CAST(SUM(a.variance_amount) AS DECIMAL(19,4))      AS net_variance_amount,
    CAST(SUM(ABS(a.variance_amount)) AS DECIMAL(19,4)) AS gross_variance_amount,
    MIN(a.issue_date)                                  AS earliest_issue_date,
    MAX(a.issue_date)                                  AS latest_issue_date
FROM reconciliation_anomalies a
WHERE a.deleted_at IS NULL
GROUP BY
    a.tenant_id,
    DATE_FORMAT(a.issue_date, '%Y-%m'),
    a.rule_code,
    a.severity,
    a.status;

CREATE OR REPLACE VIEW vw_pbi_anomalies_detail AS
SELECT
    a.id                      AS anomaly_id,
    a.tenant_id,
    a.rule_code,
    a.severity,
    a.status,
    a.cuit,
    a.issue_date,
    DATE_FORMAT(a.issue_date, '%Y-%m') AS period_month,
    a.expected_amount,
    a.actual_amount,
    a.variance_amount,
    ABS(a.variance_amount)    AS abs_variance_amount,
    a.description,
    pr.source_type            AS primary_source_type,
    pr.record_type            AS primary_record_type,
    pr.document_number        AS primary_document_number,
    pr.counterparty_name      AS counterparty_name,
    pr.currency               AS currency,
    sr.source_type            AS secondary_source_type,
    sr.document_number        AS secondary_document_number,
    assignee.full_name        AS assigned_to_name,
    resolver.full_name        AS resolved_by_name,
    a.created_at              AS detected_at_utc,
    a.resolved_at             AS resolved_at_utc
FROM reconciliation_anomalies a
INNER JOIN financial_records pr
    ON pr.id = a.primary_record_id
   AND pr.deleted_at IS NULL
LEFT JOIN financial_records sr
    ON sr.id = a.secondary_record_id
   AND sr.deleted_at IS NULL
LEFT JOIN users assignee
    ON assignee.id = a.assigned_to
LEFT JOIN users resolver
    ON resolver.id = a.resolved_by
WHERE a.deleted_at IS NULL;
