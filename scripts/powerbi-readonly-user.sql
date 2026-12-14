-- =============================================================================
-- Power BI Read-Only MySQL User Provisioning Script
-- Run once as MySQL DBA after Flyway V1..V3 migrations have completed.
-- Grants SELECT strictly on vw_pbi_* analytical views (zero OLTP write access).
-- =============================================================================

CREATE USER IF NOT EXISTS 'auditflow_pbi_ro'@'%'
    IDENTIFIED BY 'REPLACE_WITH_STRONG_PBI_PASSWORD'
    REQUIRE SSL;

GRANT SELECT ON auditflow.vw_pbi_reconciliation_summary TO 'auditflow_pbi_ro'@'%';
GRANT SELECT ON auditflow.vw_pbi_anomalies_detail TO 'auditflow_pbi_ro'@'%';

FLUSH PRIVILEGES;
