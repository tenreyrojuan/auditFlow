package com.auditflow.ingestion;

import com.auditflow.AbstractIntegrationTest;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "spring.batch.job.enabled=false",
        "spring.batch.jdbc.initialize-schema=never"
})
class IngestionIntegrationTest extends AbstractIntegrationTest {

    private static final String TENANT_ID = "tenant-ingestion-it";
    private static final String ANALYST_EMAIL = "ingestion.analyst@auditflow.local";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private ObjectMapper objectMapper;

    @BeforeEach
    void ensureTestUserExists() {
        Integer existing = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM users WHERE tenant_id = ? AND email = ?",
                Integer.class,
                TENANT_ID,
                ANALYST_EMAIL
        );
        if (existing == null || existing == 0) {
            jdbcTemplate.update(
                    """
                    INSERT INTO users (tenant_id, email, password_hash, full_name, role, active)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    TENANT_ID,
                    ANALYST_EMAIL,
                    "$2a$10$dummyhashforintegrationtestonly0000000000000000000000",
                    "Analista Ingesta Test",
                    "ANALYST",
                    true
            );
        }
    }

    @Test
    @WithMockUser(username = ANALYST_EMAIL, roles = "ANALYST")
    void uploadValidCsvPersistsExactAmountsAndRejectsDuplicateWithConflict() throws Exception {
        String csvContent = """
                cuit,issue_date,amount,currency,reference_number,description
                30-71123456-9,2026-01-15,12500.5000,ARS,FC-A-0001-00001234,Proveedor Norte SA
                30-70987654-1,2026-01-16,8300.2550,ARS,FC-A-0002-00005678,Servicios Sur SRL
                20-30445566-7,2026-01-17,45000.0000,USD,FC-B-0003-00009012,Consultora Austral
                """;
        byte[] csvBytes = csvContent.getBytes(StandardCharsets.UTF_8);

        MockMultipartFile firstUpload = new MockMultipartFile(
                "file",
                "afip_purchases_2026_01.csv",
                "text/csv",
                csvBytes
        );

        MvcResult uploadResult = mockMvc.perform(multipart("/api/v1/ingestions/upload")
                        .file(firstUpload)
                        .param("sourceType", "AFIP_PURCHASES")
                        .param("tenantId", TENANT_ID))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("COMPLETED"))
                .andExpect(jsonPath("$.tenantId").value(TENANT_ID))
                .andExpect(jsonPath("$.sourceType").value("AFIP_PURCHASES"))
                .andExpect(jsonPath("$.totalRows").value(3))
                .andExpect(jsonPath("$.processedRows").value(3))
                .andExpect(jsonPath("$.failedRows").value(0))
                .andReturn();

        JsonNode body = objectMapper.readTree(uploadResult.getResponse().getContentAsString());
        long batchId = body.get("id").asLong();

        List<BigDecimal> persistedAmounts = jdbcTemplate.queryForList(
                "SELECT amount FROM financial_records WHERE batch_id = ? ORDER BY id ASC",
                BigDecimal.class,
                batchId
        );
        assertThat(persistedAmounts).hasSize(3);
        assertThat(persistedAmounts.get(0)).isEqualByComparingTo(new BigDecimal("12500.5000"));
        assertThat(persistedAmounts.get(1)).isEqualByComparingTo(new BigDecimal("8300.2550"));
        assertThat(persistedAmounts.get(2)).isEqualByComparingTo(new BigDecimal("45000.0000"));

        mockMvc.perform(get("/api/v1/ingestions/{id}", batchId)
                        .param("tenantId", TENANT_ID))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(batchId))
                .andExpect(jsonPath("$.status").value("COMPLETED"))
                .andExpect(jsonPath("$.processedRows").value(3));

        mockMvc.perform(get("/api/v1/ingestions")
                        .param("tenantId", TENANT_ID)
                        .param("page", "0")
                        .param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(batchId));

        MockMultipartFile duplicateUpload = new MockMultipartFile(
                "file",
                "afip_purchases_2026_01.csv",
                "text/csv",
                csvBytes
        );

        mockMvc.perform(multipart("/api/v1/ingestions/upload")
                        .file(duplicateUpload)
                        .param("sourceType", "AFIP_PURCHASES")
                        .param("tenantId", TENANT_ID))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DUPLICATE_INGESTION_FILE"));

        Integer totalRecordsAfterDuplicate = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM financial_records WHERE tenant_id = ?",
                Integer.class,
                TENANT_ID
        );
        assertThat(totalRecordsAfterDuplicate).isEqualTo(3);
    }

    @Test
    @WithMockUser(username = "other.tenant.analyst@auditflow.local", roles = "ANALYST")
    void differentTenantCanUploadIdenticalCsvContentWithoutCrossTenantConflict() throws Exception {
        String otherTenant = "tenant-ingestion-other-it";
        String otherEmail = "other.tenant.analyst@auditflow.local";

        Integer existing = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM users WHERE tenant_id = ? AND email = ?",
                Integer.class,
                otherTenant,
                otherEmail
        );
        if (existing == null || existing == 0) {
            jdbcTemplate.update(
                    """
                    INSERT INTO users (tenant_id, email, password_hash, full_name, role, active)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    otherTenant,
                    otherEmail,
                    "$2a$10$dummyhashforintegrationtestonly0000000000000000000000",
                    "Analista Otro Tenant",
                    "ANALYST",
                    true
            );
        }

        String sharedCsv = """
                cuit,issue_date,amount,currency,reference_number,description
                30-71123456-9,2026-01-15,12500.5000,ARS,FC-A-0001-00001234,Proveedor Norte SA
                30-70987654-1,2026-01-16,8300.2550,ARS,FC-A-0002-00005678,Servicios Sur SRL
                20-30445566-7,2026-01-17,45000.0000,USD,FC-B-0003-00009012,Consultora Austral
                """;
        MockMultipartFile sameContentFile = new MockMultipartFile(
                "file",
                "shared_extract.csv",
                "text/csv",
                sharedCsv.getBytes(StandardCharsets.UTF_8)
        );

        mockMvc.perform(multipart("/api/v1/ingestions/upload")
                        .file(sameContentFile)
                        .param("sourceType", "AFIP_PURCHASES")
                        .param("tenantId", otherTenant))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("COMPLETED"))
                .andExpect(jsonPath("$.tenantId").value(otherTenant))
                .andExpect(jsonPath("$.processedRows").value(3));
    }
}
