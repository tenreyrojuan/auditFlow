package com.auditflow.audit;

import com.auditflow.AbstractIntegrationTest;
import com.auditflow.audit.application.AuditTrailRecorder;
import com.auditflow.audit.application.AuditTrailRecorder.AuditEntryCommand;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@AutoConfigureMockMvc
class AuditAndPowerBiViewsIntegrationTest extends AbstractIntegrationTest {

    private static final String TEST_TENANT = "tenant-audit-pbi-test";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AuditTrailRecorder auditTrailRecorder;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private Long testUserId;

    @BeforeEach
    void setUp() {
        testUserId = insertAndReturnId(
                """
                INSERT INTO users (tenant_id, email, password_hash, full_name, role, active)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                TEST_TENANT,
                "supervisor.audit@test.com",
                "$2a$10$dummyhashfortestingonly00000000000000000000000000000000",
                "Supervisora Test",
                "SUPERVISOR",
                true
        );
    }

    @AfterEach
    void tearDown() {
        jdbcTemplate.update("DELETE FROM audit_logs WHERE tenant_id = ?", TEST_TENANT);
        jdbcTemplate.update("DELETE FROM reconciliation_anomalies WHERE tenant_id = ?", TEST_TENANT);
        jdbcTemplate.update("DELETE FROM financial_records WHERE tenant_id = ?", TEST_TENANT);
        jdbcTemplate.update("DELETE FROM ingestion_batches WHERE tenant_id = ?", TEST_TENANT);
        jdbcTemplate.update("DELETE FROM users WHERE tenant_id = ?", TEST_TENANT);
    }

    @Test
    @WithMockUser(username = "supervisor.audit@test.com", roles = "SUPERVISOR")
    void shouldRecordAuditEventsAndReturnOrderedAndFilteredPageForSupervisor() throws Exception {
        auditTrailRecorder.record(new AuditEntryCommand(
                TEST_TENANT,
                "ANOMALY",
                101L,
                "STATUS_CHANGED",
                "DETECTED",
                "IN_REVIEW",
                testUserId,
                "SUPERVISOR",
                "Inicio de revisión",
                "{\"source\":\"manual\"}"
        ));

        auditTrailRecorder.record(new AuditEntryCommand(
                TEST_TENANT,
                "INGESTION_BATCH",
                202L,
                "BATCH_COMPLETED",
                "PROCESSING",
                "COMPLETED",
                testUserId,
                "SUPERVISOR",
                "Lote procesado",
                "{\"rows\":2}"
        ));

        auditTrailRecorder.record(new AuditEntryCommand(
                TEST_TENANT,
                "ANOMALY",
                101L,
                "STATUS_CHANGED",
                "IN_REVIEW",
                "RECONCILED",
                testUserId,
                "SUPERVISOR",
                "Conciliación confirmada",
                "{\"verified\":true}"
        ));

        mockMvc.perform(get("/api/v1/audit-logs")
                        .param("tenantId", TEST_TENANT))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.content.length()").value(3))
                .andExpect(jsonPath("$.content[0].entityType").value("ANOMALY"))
                .andExpect(jsonPath("$.content[0].newState").value("RECONCILED"))
                .andExpect(jsonPath("$.content[1].entityType").value("INGESTION_BATCH"))
                .andExpect(jsonPath("$.content[1].newState").value("COMPLETED"))
                .andExpect(jsonPath("$.content[2].entityType").value("ANOMALY"))
                .andExpect(jsonPath("$.content[2].newState").value("IN_REVIEW"));

        mockMvc.perform(get("/api/v1/audit-logs")
                        .param("tenantId", TEST_TENANT)
                        .param("entityType", "ANOMALY"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content.length()").value(2))
                .andExpect(jsonPath("$.content[0].entityType").value("ANOMALY"))
                .andExpect(jsonPath("$.content[0].newState").value("RECONCILED"))
                .andExpect(jsonPath("$.content[1].entityType").value("ANOMALY"))
                .andExpect(jsonPath("$.content[1].newState").value("IN_REVIEW"));

        Long latestEventId = jdbcTemplate.queryForObject(
                "SELECT id FROM audit_logs WHERE tenant_id = ? ORDER BY occurred_at DESC, id DESC LIMIT 1",
                Long.class,
                TEST_TENANT
        );
        mockMvc.perform(get("/api/v1/audit-logs/{id}", latestEventId)
                        .param("tenantId", TEST_TENANT))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(latestEventId))
                .andExpect(jsonPath("$.newState").value("RECONCILED"));

        mockMvc.perform(get("/api/v1/audit-logs/{id}", 999999999L)
                        .param("tenantId", TEST_TENANT))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("AUDIT_LOG_NOT_FOUND"));
    }

    @Test
    @WithMockUser(username = "analyst.audit@test.com", roles = "ANALYST")
    void shouldForbidAuditLogsQueryForAnalyst() throws Exception {
        mockMvc.perform(get("/api/v1/audit-logs")
                        .param("tenantId", TEST_TENANT))
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldExecutePowerBiViewsWithExactCountsAndBigDecimalAmounts() {
        Long batchId = insertAndReturnId(
                """
                INSERT INTO ingestion_batches (
                    tenant_id, source_type, original_filename, file_hash, status,
                    total_rows, processed_rows, failed_rows, uploaded_by
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                TEST_TENANT,
                "AFIP_PURCHASES",
                "afip_2026_05.csv",
                "a".repeat(64),
                "COMPLETED",
                2,
                2,
                0,
                testUserId
        );

        Date issueDate = Date.valueOf(LocalDate.of(2026, 5, 15));
        BigDecimal expectedAmount = new BigDecimal("12100.0000");
        BigDecimal actualAmount = new BigDecimal("11495.0000");
        BigDecimal varianceAmount = new BigDecimal("-605.0000");
        BigDecimal absVarianceAmount = new BigDecimal("605.0000");

        Long primaryRecordId = insertAndReturnId(
                """
                INSERT INTO financial_records (
                    tenant_id, batch_id, source_type, record_type, cuit, counterparty_name,
                    document_number, issue_date, currency, net_amount, tax_amount, amount, row_hash
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                TEST_TENANT,
                batchId,
                "AFIP_PURCHASES",
                "INVOICE_A",
                "30712345678",
                "Proveedor Demo S.A.",
                "0001-00001234",
                issueDate,
                "ARS",
                new BigDecimal("10000.0000"),
                new BigDecimal("2100.0000"),
                expectedAmount,
                "b".repeat(64)
        );

        Long secondaryRecordId = insertAndReturnId(
                """
                INSERT INTO financial_records (
                    tenant_id, batch_id, source_type, record_type, cuit, counterparty_name,
                    document_number, issue_date, currency, net_amount, tax_amount, amount, row_hash
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                TEST_TENANT,
                batchId,
                "ERP_LEDGER",
                "INVOICE_A",
                "30712345678",
                "Proveedor Demo S.A.",
                "0001-00001234",
                issueDate,
                "ARS",
                new BigDecimal("9500.0000"),
                new BigDecimal("1995.0000"),
                actualAmount,
                "c".repeat(64)
        );

        insertAndReturnId(
                """
                INSERT INTO reconciliation_anomalies (
                    tenant_id, rule_code, severity, status, primary_record_id, secondary_record_id,
                    cuit, issue_date, expected_amount, actual_amount, variance_amount, description, assigned_to
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                TEST_TENANT,
                "AMOUNT_MISMATCH",
                "HIGH",
                "DETECTED",
                primaryRecordId,
                secondaryRecordId,
                "30712345678",
                issueDate,
                expectedAmount,
                actualAmount,
                varianceAmount,
                "Diferencia de importe entre AFIP y ERP",
                testUserId
        );

        List<Map<String, Object>> summaryRows = jdbcTemplate.queryForList(
                "SELECT * FROM vw_pbi_reconciliation_summary WHERE tenant_id = ?",
                TEST_TENANT
        );
        assertThat(summaryRows).hasSize(1);
        Map<String, Object> summary = summaryRows.getFirst();
        assertThat(summary.get("period_month")).isEqualTo("2026-05");
        assertThat(summary.get("rule_code")).isEqualTo("AMOUNT_MISMATCH");
        assertThat(summary.get("severity")).isEqualTo("HIGH");
        assertThat(summary.get("status")).isEqualTo("DETECTED");
        assertThat(((Number) summary.get("anomaly_count")).longValue()).isEqualTo(1L);
        assertThat((BigDecimal) summary.get("total_expected_amount")).isEqualByComparingTo(expectedAmount);
        assertThat((BigDecimal) summary.get("total_actual_amount")).isEqualByComparingTo(actualAmount);
        assertThat((BigDecimal) summary.get("net_variance_amount")).isEqualByComparingTo(varianceAmount);
        assertThat((BigDecimal) summary.get("gross_variance_amount")).isEqualByComparingTo(absVarianceAmount);

        List<Map<String, Object>> detailRows = jdbcTemplate.queryForList(
                "SELECT * FROM vw_pbi_anomalies_detail WHERE tenant_id = ?",
                TEST_TENANT
        );
        assertThat(detailRows).hasSize(1);
        Map<String, Object> detail = detailRows.getFirst();
        assertThat(detail.get("rule_code")).isEqualTo("AMOUNT_MISMATCH");
        assertThat(detail.get("severity")).isEqualTo("HIGH");
        assertThat(detail.get("status")).isEqualTo("DETECTED");
        assertThat(detail.get("cuit")).isEqualTo("30712345678");
        assertThat(detail.get("period_month")).isEqualTo("2026-05");
        assertThat((BigDecimal) detail.get("expected_amount")).isEqualByComparingTo(expectedAmount);
        assertThat((BigDecimal) detail.get("actual_amount")).isEqualByComparingTo(actualAmount);
        assertThat((BigDecimal) detail.get("variance_amount")).isEqualByComparingTo(varianceAmount);
        assertThat((BigDecimal) detail.get("abs_variance_amount")).isEqualByComparingTo(absVarianceAmount);
        assertThat(detail.get("primary_source_type")).isEqualTo("AFIP_PURCHASES");
        assertThat(detail.get("secondary_source_type")).isEqualTo("ERP_LEDGER");
        assertThat(detail.get("primary_document_number")).isEqualTo("0001-00001234");
        assertThat(detail.get("secondary_document_number")).isEqualTo("0001-00001234");
        assertThat(detail.get("assigned_to_name")).isEqualTo("Supervisora Test");
    }

    private Long insertAndReturnId(String sql, Object... args) {
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            for (int i = 0; i < args.length; i++) {
                ps.setObject(i + 1, args[i]);
            }
            return ps;
        }, keyHolder);
        return Objects.requireNonNull(keyHolder.getKey(), "Generated key must not be null").longValue();
    }
}
