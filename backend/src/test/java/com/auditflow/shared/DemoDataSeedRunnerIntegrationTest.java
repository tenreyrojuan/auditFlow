package com.auditflow.shared;

import com.auditflow.AbstractIntegrationTest;
import com.auditflow.identity.domain.User;
import com.auditflow.identity.infrastructure.persistence.JpaUserRepository;
import com.auditflow.reconciliation.domain.AnomalySeverity;
import com.auditflow.reconciliation.domain.AnomalyStatus;
import com.auditflow.reconciliation.domain.ReconciliationAnomaly;
import com.auditflow.reconciliation.infrastructure.persistence.ReconciliationAnomalyJpaRepository;
import com.auditflow.shared.infrastructure.seed.DemoDataSeedRunner;
import com.auditflow.shared.infrastructure.seed.DemoDataSeedRunner.SeedExecutionSummary;
import com.auditflow.shared.infrastructure.seed.DemoDataSeedRunner.SeedOutcomeStatus;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

class DemoDataSeedRunnerIntegrationTest extends AbstractIntegrationTest {

    private static final String TEST_TENANT_ID = "tenant-demo-seed-it";

    @Autowired
    private DemoDataSeedRunner demoDataSeedRunner;

    @Autowired
    private JpaUserRepository userRepository;

    @Autowired
    private ReconciliationAnomalyJpaRepository anomalyRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @AfterEach
    void tearDown() {
        jdbcTemplate.update("DELETE FROM audit_logs WHERE tenant_id = ?", TEST_TENANT_ID);
        jdbcTemplate.update("DELETE FROM reconciliation_anomalies WHERE tenant_id = ?", TEST_TENANT_ID);
        jdbcTemplate.update("DELETE FROM financial_records WHERE tenant_id = ?", TEST_TENANT_ID);
        jdbcTemplate.update("DELETE FROM ingestion_batches WHERE tenant_id = ?", TEST_TENANT_ID);
        jdbcTemplate.update("DELETE FROM users WHERE tenant_id = ?", TEST_TENANT_ID);
    }

    @Test
    void shouldBeDisabledByDefaultWhenEnvFlagIsNotEnabled() {
        SeedExecutionSummary summary = demoDataSeedRunner.executeIfEnabled();
        assertThat(summary.status()).isEqualTo(SeedOutcomeStatus.DISABLED);
        assertThat(summary.usersCreated()).isZero();
        assertThat(summary.csvBatchesCreated()).isZero();
    }

    @Test
    void shouldSeedCompleteFiveMonthDatasetAndRemainStrictlyIdempotentOnSecondRun() {
        // First execution populates users, 10 CSV batches, financial records, anomalies, and staggered audit logs
        SeedExecutionSummary firstRun = demoDataSeedRunner.seedTenant(TEST_TENANT_ID);

        assertThat(firstRun.status()).isEqualTo(SeedOutcomeStatus.EXECUTED);
        assertThat(firstRun.usersCreated()).isEqualTo(4);
        assertThat(firstRun.csvBatchesCreated()).isEqualTo(10);
        assertThat(firstRun.recordsProcessed()).isEqualTo(299);
        assertThat(firstRun.anomaliesCreated()).isEqualTo(21);
        assertThat(firstRun.anomaliesTransitioned()).isGreaterThanOrEqualTo(14);
        assertThat(firstRun.auditEventsCreated()).isGreaterThanOrEqualTo(50);

        int usersAfterFirst = countRows("users");
        int batchesAfterFirst = countRows("ingestion_batches");
        int recordsAfterFirst = countRows("financial_records");
        int anomaliesAfterFirst = countRows("reconciliation_anomalies");
        int auditLogsAfterFirst = countRows("audit_logs");

        assertThat(usersAfterFirst).isEqualTo(4);
        assertThat(batchesAfterFirst).isEqualTo(10);
        assertThat(recordsAfterFirst).isEqualTo(299);
        assertThat(anomaliesAfterFirst).isEqualTo(21);
        assertThat(auditLogsAfterFirst).isEqualTo(firstRun.auditEventsCreated());

        // Verify password hashing works for seeded corporate accounts
        User manager = userRepository
                .findByTenantIdAndEmailAndDeletedAtIsNull(TEST_TENANT_ID, DemoDataSeedRunner.MANAGER_EMAIL)
                .orElseThrow();
        assertThat(passwordEncoder.matches("AuditFlowDemo2026!", manager.getPasswordHash())).isTrue();

        // Verify anomaly diversity: all 4 severities, all 3 rule codes, and actionable statuses
        List<ReconciliationAnomaly> anomalies = anomalyRepository
                .findByTenantIdAndDeletedAtIsNullOrderByIssueDateAscIdAsc(TEST_TENANT_ID);
        Set<AnomalySeverity> severities = anomalies.stream()
                .map(ReconciliationAnomaly::getSeverity)
                .collect(Collectors.toSet());
        Set<AnomalyStatus> statuses = anomalies.stream()
                .map(ReconciliationAnomaly::getStatus)
                .collect(Collectors.toSet());
        Set<String> ruleCodes = anomalies.stream()
                .map(ReconciliationAnomaly::getRuleCode)
                .collect(Collectors.toSet());

        assertThat(severities).containsExactlyInAnyOrder(
                AnomalySeverity.LOW,
                AnomalySeverity.MEDIUM,
                AnomalySeverity.HIGH,
                AnomalySeverity.CRITICAL
        );
        assertThat(statuses).containsExactlyInAnyOrder(
                AnomalyStatus.DETECTED,
                AnomalyStatus.IN_REVIEW,
                AnomalyStatus.RECONCILED,
                AnomalyStatus.OBSERVED,
                AnomalyStatus.CLOSED
        );
        assertThat(ruleCodes).containsExactlyInAnyOrder(
                "AMOUNT_MISMATCH",
                "DUPLICATE_RECORD",
                "UNMATCHED_COUNTERPART"
        );

        // Verify audit logs span multiple consecutive months (staggered timeline, not all same timestamp)
        List<String> distinctAuditMonths = jdbcTemplate.queryForList(
                "SELECT DISTINCT DATE_FORMAT(occurred_at, '%Y-%m') AS ym FROM audit_logs WHERE tenant_id = ? ORDER BY ym",
                String.class,
                TEST_TENANT_ID
        );
        assertThat(distinctAuditMonths).containsExactly("2026-08", "2026-09", "2026-10", "2026-11", "2026-12");

        // Verify Power BI summary view reflects all 5 months cleanly
        List<String> pbiMonths = jdbcTemplate.queryForList(
                "SELECT DISTINCT period_month FROM vw_pbi_reconciliation_summary WHERE tenant_id = ? ORDER BY period_month",
                String.class,
                TEST_TENANT_ID
        );
        assertThat(pbiMonths).containsExactly("2026-08", "2026-09", "2026-10", "2026-11", "2026-12");

        // Verify every closed anomaly has resolved_at >= created_at
        List<Map<String, Object>> closedTimestamps = jdbcTemplate.queryForList(
                "SELECT created_at, resolved_at FROM reconciliation_anomalies WHERE tenant_id = ? AND status = 'CLOSED'",
                TEST_TENANT_ID
        );
        assertThat(closedTimestamps).isNotEmpty();
        for (Map<String, Object> row : closedTimestamps) {
            Instant createdAt = ((Timestamp) row.get("created_at")).toInstant();
            Instant resolvedAt = ((Timestamp) row.get("resolved_at")).toInstant();
            assertThat(resolvedAt).isAfterOrEqualTo(createdAt);
        }

        // Second execution MUST be a complete no-op without duplicating rows or throwing exceptions
        SeedExecutionSummary secondRun = demoDataSeedRunner.seedTenant(TEST_TENANT_ID);

        assertThat(secondRun.status()).isEqualTo(SeedOutcomeStatus.SKIPPED_ALREADY_SEEDED);
        assertThat(secondRun.usersCreated()).isZero();
        assertThat(secondRun.csvBatchesCreated()).isZero();
        assertThat(secondRun.recordsProcessed()).isZero();
        assertThat(secondRun.anomaliesCreated()).isZero();
        assertThat(secondRun.anomaliesTransitioned()).isZero();
        assertThat(secondRun.auditEventsCreated()).isZero();

        assertThat(countRows("users")).isEqualTo(usersAfterFirst);
        assertThat(countRows("ingestion_batches")).isEqualTo(batchesAfterFirst);
        assertThat(countRows("financial_records")).isEqualTo(recordsAfterFirst);
        assertThat(countRows("reconciliation_anomalies")).isEqualTo(anomaliesAfterFirst);
        assertThat(countRows("audit_logs")).isEqualTo(auditLogsAfterFirst);
    }

    private int countRows(String tableName) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM " + tableName + " WHERE tenant_id = ?",
                Integer.class,
                TEST_TENANT_ID
        );
        return count != null ? count : 0;
    }
}
