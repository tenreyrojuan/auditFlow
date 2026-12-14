package com.auditflow.reconciliation;

import com.auditflow.AbstractIntegrationTest;
import com.auditflow.identity.application.AuthenticatedUser;
import com.auditflow.identity.domain.UserRole;
import com.auditflow.reconciliation.application.TransitionAnomalyRequest;
import com.auditflow.reconciliation.domain.AnomalyStatus;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.math.BigDecimal;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@AutoConfigureMockMvc
class ReconciliationIntegrationTest extends AbstractIntegrationTest {

    private static final String TENANT_ID = "tenant-reconciliation-it";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private ObjectMapper objectMapper;

    private Long analystUserId;
    private Long supervisorUserId;
    private Long afipBatchId;
    private Long bankBatchId;

    @BeforeEach
    void setUp() {
        analystUserId = insertUser("analyst@reconciliation.test", "Analista Test", UserRole.ANALYST);
        supervisorUserId = insertUser("supervisor@reconciliation.test", "Supervisor Test", UserRole.SUPERVISOR);
        afipBatchId = insertBatch("AFIP_PURCHASES", "afip_compras.csv", analystUserId);
        bankBatchId = insertBatch("BANK_STATEMENT", "banco_extracto.csv", analystUserId);
    }

    @AfterEach
    void tearDown() {
        jdbcTemplate.update("DELETE FROM audit_logs WHERE tenant_id = ?", TENANT_ID);
        jdbcTemplate.update("DELETE FROM reconciliation_anomalies WHERE tenant_id = ?", TENANT_ID);
        jdbcTemplate.update("DELETE FROM financial_records WHERE tenant_id = ?", TENANT_ID);
        jdbcTemplate.update("DELETE FROM ingestion_batches WHERE tenant_id = ?", TENANT_ID);
        jdbcTemplate.update("DELETE FROM users WHERE tenant_id = ?", TENANT_ID);
    }

    @Test
    void shouldDetectAndPersistDuplicateAndUnmatchedAnomaliesOnRun() throws Exception {
        // Duplicate pair in AFIP_PURCHASES + matching BANK_STATEMENT within +/- 3 days
        insertFinancialRecord(
                afipBatchId, "AFIP_PURCHASES", "INVOICE_A",
                "30-71234567-9", "0001-00000100", LocalDate.of(2026, 3, 10),
                new BigDecimal("15000.0000")
        );
        insertFinancialRecord(
                afipBatchId, "AFIP_PURCHASES", "INVOICE_A",
                "30-71234567-9", "0001-00000100", LocalDate.of(2026, 3, 10),
                new BigDecimal("15000.0000")
        );
        insertFinancialRecord(
                bankBatchId, "BANK_STATEMENT", "DEBIT",
                "30-71234567-9", "BANK-REF-001", LocalDate.of(2026, 3, 11),
                new BigDecimal("15000.0000")
        );

        // Unmatched AFIP invoice with no bank counterpart
        insertFinancialRecord(
                afipBatchId, "AFIP_PURCHASES", "INVOICE_A",
                "30-79999999-1", "0001-00000200", LocalDate.of(2026, 3, 15),
                new BigDecimal("42500.5000")
        );

        // First run creates 2 anomalies in DETECTED status
        mockMvc.perform(post("/api/v1/reconciliations/run")
                        .param("tenantId", TENANT_ID)
                        .with(asUser(analystUserId, "analyst@reconciliation.test", UserRole.ANALYST)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tenantId", is(TENANT_ID)))
                .andExpect(jsonPath("$.totalFindings", is(2)))
                .andExpect(jsonPath("$.newAnomaliesCreated", is(2)))
                .andExpect(jsonPath("$.skippedExisting", is(0)));

        // Second run does not duplicate open anomalies
        mockMvc.perform(post("/api/v1/reconciliations/run")
                        .param("tenantId", TENANT_ID)
                        .with(asUser(analystUserId, "analyst@reconciliation.test", UserRole.ANALYST)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.newAnomaliesCreated", is(0)))
                .andExpect(jsonPath("$.skippedExisting", is(2)));

        // Verify paginated list and filters
        mockMvc.perform(get("/api/v1/reconciliations/anomalies")
                        .param("tenantId", TENANT_ID)
                        .param("status", "DETECTED")
                        .with(asUser(analystUserId, "analyst@reconciliation.test", UserRole.ANALYST)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements", is(2)))
                .andExpect(jsonPath("$.content[*].ruleCode",
                        containsInAnyOrder("DUPLICATE_RECORD", "UNMATCHED_COUNTERPART")))
                .andExpect(jsonPath("$.content[*].status",
                        containsInAnyOrder("DETECTED", "DETECTED")));

        mockMvc.perform(get("/api/v1/reconciliations/anomalies")
                        .param("tenantId", TENANT_ID)
                        .param("severity", "HIGH")
                        .with(asUser(analystUserId, "analyst@reconciliation.test", UserRole.ANALYST)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements", is(1)))
                .andExpect(jsonPath("$.content[0].ruleCode", is("DUPLICATE_RECORD")));
    }

    @Test
    void shouldCompleteValidLifecycleTransitionsAndRecordAuditTrail() throws Exception {
        Long anomalyId = seedSingleUnmatchedAnomaly();

        // DETECTED -> IN_REVIEW (ANALYST)
        mockMvc.perform(patch("/api/v1/reconciliations/anomalies/{id}/status", anomalyId)
                        .with(asUser(analystUserId, "analyst@reconciliation.test", UserRole.ANALYST))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new TransitionAnomalyRequest(AnomalyStatus.IN_REVIEW, "Tomado para análisis.")
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("IN_REVIEW")));

        // IN_REVIEW -> RECONCILED (ANALYST)
        mockMvc.perform(patch("/api/v1/reconciliations/anomalies/{id}/status", anomalyId)
                        .with(asUser(analystUserId, "analyst@reconciliation.test", UserRole.ANALYST))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new TransitionAnomalyRequest(AnomalyStatus.RECONCILED, "Conciliado con comprobante.")
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("RECONCILED")));

        // RECONCILED -> CLOSED (SUPERVISOR)
        mockMvc.perform(patch("/api/v1/reconciliations/anomalies/{id}/status", anomalyId)
                        .with(asUser(supervisorUserId, "supervisor@reconciliation.test", UserRole.SUPERVISOR))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new TransitionAnomalyRequest(AnomalyStatus.CLOSED, "Aprobado y cerrado por supervisión.")
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("CLOSED")))
                .andExpect(jsonPath("$.resolvedBy", is(supervisorUserId.intValue())))
                .andExpect(jsonPath("$.resolvedAt", notNullValue()));

        Integer auditCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM audit_logs WHERE tenant_id = ? AND entity_id = ?",
                Integer.class,
                TENANT_ID,
                anomalyId
        );
        assertThat(auditCount).isEqualTo(3);
    }

    @Test
    void shouldForbidAnalystFromClosingAnomaly() throws Exception {
        Long anomalyId = seedSingleUnmatchedAnomaly();

        transitionAs(anomalyId, AnomalyStatus.IN_REVIEW, "Inicio revisión.", analystUserId,
                "analyst@reconciliation.test", UserRole.ANALYST);
        transitionAs(anomalyId, AnomalyStatus.RECONCILED, "Conciliado.", analystUserId,
                "analyst@reconciliation.test", UserRole.ANALYST);

        mockMvc.perform(patch("/api/v1/reconciliations/anomalies/{id}/status", anomalyId)
                        .with(asUser(analystUserId, "analyst@reconciliation.test", UserRole.ANALYST))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new TransitionAnomalyRequest(AnomalyStatus.CLOSED, "Intento de cierre sin permiso.")
                        )))
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldReturnConflictWhenModifyingClosedAnomaly() throws Exception {
        Long anomalyId = seedSingleUnmatchedAnomaly();

        transitionAs(anomalyId, AnomalyStatus.IN_REVIEW, "Inicio revisión.", analystUserId,
                "analyst@reconciliation.test", UserRole.ANALYST);
        transitionAs(anomalyId, AnomalyStatus.RECONCILED, "Conciliado.", analystUserId,
                "analyst@reconciliation.test", UserRole.ANALYST);
        transitionAs(anomalyId, AnomalyStatus.CLOSED, "Cerrado por supervisor.", supervisorUserId,
                "supervisor@reconciliation.test", UserRole.SUPERVISOR);

        mockMvc.perform(patch("/api/v1/reconciliations/anomalies/{id}/status", anomalyId)
                        .with(asUser(supervisorUserId, "supervisor@reconciliation.test", UserRole.SUPERVISOR))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new TransitionAnomalyRequest(AnomalyStatus.IN_REVIEW, "Intento de reabrir.")
                        )))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code", is("INVALID_STATE_TRANSITION")));
    }

    @Test
    void shouldNotReopenClosedAnomalyOnSubsequentReconciliationRunAndShouldReturnDetailById() throws Exception {
        Long anomalyId = seedSingleUnmatchedAnomaly();

        mockMvc.perform(get("/api/v1/reconciliations/anomalies/{id}", anomalyId)
                        .param("tenantId", TENANT_ID)
                        .with(asUser(analystUserId, "analyst@reconciliation.test", UserRole.ANALYST)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(anomalyId.intValue())))
                .andExpect(jsonPath("$.status", is("DETECTED")));

        transitionAs(anomalyId, AnomalyStatus.IN_REVIEW, "Inicio revisión.", analystUserId,
                "analyst@reconciliation.test", UserRole.ANALYST);
        transitionAs(anomalyId, AnomalyStatus.RECONCILED, "Conciliado.", analystUserId,
                "analyst@reconciliation.test", UserRole.ANALYST);
        transitionAs(anomalyId, AnomalyStatus.CLOSED, "Cerrado definitivo.", supervisorUserId,
                "supervisor@reconciliation.test", UserRole.SUPERVISOR);

        // Re-running reconciliation must NOT recreate the closed anomaly
        mockMvc.perform(post("/api/v1/reconciliations/run")
                        .param("tenantId", TENANT_ID)
                        .with(asUser(analystUserId, "analyst@reconciliation.test", UserRole.ANALYST)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.newAnomaliesCreated", is(0)))
                .andExpect(jsonPath("$.skippedExisting", is(1)));
    }

    @Test
    void shouldEnforceCurrencyMatchAndIgnoreFailedBatchesDuringReconciliation() throws Exception {
        // USD invoice + ARS bank movement with same CUIT and numeric amount -> must remain UNMATCHED
        insertFinancialRecord(
                afipBatchId, "AFIP_PURCHASES", "INVOICE_A",
                "30-77777777-3", "0003-00000100", LocalDate.of(2026, 4, 10),
                "USD", new BigDecimal("1000.0000")
        );
        insertFinancialRecord(
                bankBatchId, "BANK_STATEMENT", "DEBIT",
                "30-77777777-3", "BANK-ARS-100", LocalDate.of(2026, 4, 10),
                "ARS", new BigDecimal("1000.0000")
        );

        // Record inside a FAILED batch -> must be completely ignored
        Long failedBatchId = insertBatchWithStatus("AFIP_PURCHASES", "broken.csv", analystUserId, "FAILED");
        insertFinancialRecord(
                failedBatchId, "AFIP_PURCHASES", "INVOICE_A",
                "30-76666666-4", "0004-00000999", LocalDate.of(2026, 4, 12),
                "ARS", new BigDecimal("5000.0000")
        );

        mockMvc.perform(post("/api/v1/reconciliations/run")
                        .param("tenantId", TENANT_ID)
                        .with(asUser(analystUserId, "analyst@reconciliation.test", UserRole.ANALYST)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalFindings", is(1)))
                .andExpect(jsonPath("$.newAnomaliesCreated", is(1)));
    }

    private Long seedSingleUnmatchedAnomaly() throws Exception {
        insertFinancialRecord(
                afipBatchId, "AFIP_PURCHASES", "INVOICE_A",
                "30-78888888-2", "0002-00000300", LocalDate.of(2026, 3, 20),
                new BigDecimal("9800.0000")
        );

        mockMvc.perform(post("/api/v1/reconciliations/run")
                        .param("tenantId", TENANT_ID)
                        .with(asUser(analystUserId, "analyst@reconciliation.test", UserRole.ANALYST)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.newAnomaliesCreated", is(1)));

        Long anomalyId = jdbcTemplate.queryForObject(
                "SELECT id FROM reconciliation_anomalies WHERE tenant_id = ? LIMIT 1",
                Long.class,
                TENANT_ID
        );
        assertThat(anomalyId).isNotNull();
        return anomalyId;
    }

    private void transitionAs(
            Long anomalyId,
            AnomalyStatus targetStatus,
            String note,
            Long userId,
            String email,
            UserRole role
    ) throws Exception {
        mockMvc.perform(patch("/api/v1/reconciliations/anomalies/{id}/status", anomalyId)
                        .with(asUser(userId, email, role))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new TransitionAnomalyRequest(targetStatus, note))))
                .andExpect(status().isOk());
    }

    private RequestPostProcessor asUser(Long userId, String email, UserRole role) {
        AuthenticatedUser principal = new AuthenticatedUser(userId, TENANT_ID, email, role);
        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                principal,
                null,
                List.of(new SimpleGrantedAuthority("ROLE_" + role.name()))
        );
        return SecurityMockMvcRequestPostProcessors.authentication(auth);
    }

    private Long insertUser(String email, String fullName, UserRole role) {
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO users (tenant_id, email, password_hash, full_name, role, active) VALUES (?, ?, ?, ?, ?, TRUE)",
                    Statement.RETURN_GENERATED_KEYS
            );
            ps.setString(1, TENANT_ID);
            ps.setString(2, email);
            ps.setString(3, "$2a$10$dummyhashforintegrationtests00000000000000000000000000");
            ps.setString(4, fullName);
            ps.setString(5, role.name());
            return ps;
        }, keyHolder);
        return keyHolder.getKey().longValue();
    }

    private Long insertBatch(String sourceType, String filename, Long uploadedBy) {
        return insertBatchWithStatus(sourceType, filename, uploadedBy, "COMPLETED");
    }

    private Long insertBatchWithStatus(String sourceType, String filename, Long uploadedBy, String status) {
        KeyHolder keyHolder = new GeneratedKeyHolder();
        String fileHash = (UUID.randomUUID().toString() + UUID.randomUUID()).replace("-", "").substring(0, 64);
        jdbcTemplate.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO ingestion_batches (tenant_id, source_type, original_filename, file_hash, status, total_rows, processed_rows, failed_rows, uploaded_by) "
                            + "VALUES (?, ?, ?, ?, ?, 1, 1, 0, ?)",
                    Statement.RETURN_GENERATED_KEYS
            );
            ps.setString(1, TENANT_ID);
            ps.setString(2, sourceType);
            ps.setString(3, filename);
            ps.setString(4, fileHash);
            ps.setString(5, status);
            ps.setLong(6, uploadedBy);
            return ps;
        }, keyHolder);
        return keyHolder.getKey().longValue();
    }

    private void insertFinancialRecord(
            Long batchId,
            String sourceType,
            String recordType,
            String cuit,
            String documentNumber,
            LocalDate issueDate,
            BigDecimal amount
    ) {
        insertFinancialRecord(batchId, sourceType, recordType, cuit, documentNumber, issueDate, "ARS", amount);
    }

    private void insertFinancialRecord(
            Long batchId,
            String sourceType,
            String recordType,
            String cuit,
            String documentNumber,
            LocalDate issueDate,
            String currency,
            BigDecimal amount
    ) {
        String rowHash = (UUID.randomUUID().toString() + UUID.randomUUID()).replace("-", "").substring(0, 64);
        jdbcTemplate.update(
                "INSERT INTO financial_records (tenant_id, batch_id, source_type, record_type, cuit, document_number, issue_date, currency, net_amount, tax_amount, amount, row_hash) "
                        + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0.0000, ?, ?)",
                TENANT_ID,
                batchId,
                sourceType,
                recordType,
                cuit,
                documentNumber,
                Date.valueOf(issueDate),
                currency,
                amount,
                amount,
                rowHash
        );
    }
}
