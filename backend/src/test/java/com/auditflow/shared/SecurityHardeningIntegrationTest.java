package com.auditflow.shared;

import com.auditflow.AbstractIntegrationTest;
import com.auditflow.identity.application.JwtProperties;
import com.auditflow.identity.application.LoginRequest;
import com.auditflow.identity.domain.User;
import com.auditflow.identity.domain.UserRole;
import com.auditflow.identity.infrastructure.persistence.JpaUserRepository;
import com.auditflow.shared.infrastructure.security.RateLimitingFilter;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "auditflow.security.rate-limit.enabled=true",
        "auditflow.security.rate-limit.login-requests-per-minute=3",
        "auditflow.security.rate-limit.heavy-requests-per-minute=5",
        "auditflow.security.rate-limit.default-requests-per-minute=50",
        "auditflow.security.cors.allowed-origins=http://localhost:5173",
        "spring.batch.job.enabled=false",
        "spring.batch.jdbc.initialize-schema=never"
})
class SecurityHardeningIntegrationTest extends AbstractIntegrationTest {

    private static final String TENANT_ID = "tenant-security-it";
    private static final String OTHER_TENANT_ID = "tenant-other-unauthorized";
    private static final String SUPERVISOR_EMAIL = "supervisor.security@auditflow.local";
    private static final String SUPERVISOR_PASSWORD = "SecurityPass123!";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JpaUserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private RateLimitingFilter rateLimitingFilter;

    private User supervisorUser;

    @BeforeEach
    void setUp() {
        rateLimitingFilter.clear();
        supervisorUser = userRepository.save(new User(
                TENANT_ID,
                SUPERVISOR_EMAIL,
                passwordEncoder.encode(SUPERVISOR_PASSWORD),
                "Supervisor Seguridad",
                UserRole.SUPERVISOR
        ));
    }

    @AfterEach
    void tearDown() {
        rateLimitingFilter.clear();
        jdbcTemplate.update("DELETE FROM audit_logs WHERE tenant_id = ?", TENANT_ID);
        jdbcTemplate.update("DELETE FROM reconciliation_anomalies WHERE tenant_id = ?", TENANT_ID);
        jdbcTemplate.update("DELETE FROM financial_records WHERE tenant_id = ?", TENANT_ID);
        jdbcTemplate.update("DELETE FROM ingestion_batches WHERE tenant_id = ?", TENANT_ID);
        jdbcTemplate.update("DELETE FROM users WHERE tenant_id = ?", TENANT_ID);
    }

    @Test
    void loginExceedingRateLimitReturnsTooManyRequestsWithProblemDetailAndRetryAfter() throws Exception {
        String payload = objectMapper.writeValueAsString(
                new LoginRequest("nonexistent.ratelimit@auditflow.local", "InvalidPass123!")
        );

        for (int attempt = 0; attempt < 3; attempt++) {
            mockMvc.perform(post("/api/v1/auth/login")
                            .with(remoteAddr("198.51.100.10"))
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(payload))
                    .andExpect(status().isUnauthorized());
        }

        MvcResult blockedResult = mockMvc.perform(post("/api/v1/auth/login")
                        .with(remoteAddr("198.51.100.10"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists(HttpHeaders.RETRY_AFTER))
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(429))
                .andExpect(jsonPath("$.code").value("RATE_LIMIT_EXCEEDED"))
                .andExpect(jsonPath("$.detail").isNotEmpty())
                .andReturn();

        String retryAfter = blockedResult.getResponse().getHeader(HttpHeaders.RETRY_AFTER);
        assertThat(retryAfter).isNotNull();
        assertThat(Long.parseLong(retryAfter)).isGreaterThanOrEqualTo(1L);
    }

    @Test
    void apiResponsesIncludeRequiredSecurityHeaders() throws Exception {
        String token = loginAndGetAccessToken("198.51.100.20");

        mockMvc.perform(get("/api/v1/auth/me")
                        .with(remoteAddr("198.51.100.20"))
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("X-Frame-Options", "DENY"))
                .andExpect(header().string("Referrer-Policy", "no-referrer"))
                .andExpect(header().string(
                        "Content-Security-Policy",
                        "default-src 'none'; frame-ancestors 'none'"
                ));
    }

    @Test
    void corsRejectsUnauthorizedOriginAndAllowsConfiguredOrigin() throws Exception {
        String token = loginAndGetAccessToken("198.51.100.30");

        mockMvc.perform(options("/api/v1/auth/me")
                        .with(remoteAddr("198.51.100.30"))
                        .header(HttpHeaders.ORIGIN, "https://evil.example")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET"))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN));

        mockMvc.perform(get("/api/v1/auth/me")
                        .with(remoteAddr("198.51.100.30"))
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .header(HttpHeaders.ORIGIN, "https://evil.example"))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN));

        mockMvc.perform(options("/api/v1/auth/me")
                        .with(remoteAddr("198.51.100.30"))
                        .header(HttpHeaders.ORIGIN, "http://localhost:5173")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "Authorization"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "http://localhost:5173"));
    }

    @Test
    void contextParameterTamperingIsRejectedWithForbidden() throws Exception {
        String token = loginAndGetAccessToken("198.51.100.40");

        mockMvc.perform(get("/api/v1/ingestions")
                        .with(remoteAddr("198.51.100.40"))
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .param("tenantId", OTHER_TENANT_ID))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));

        mockMvc.perform(get("/api/v1/reconciliations/anomalies")
                        .with(remoteAddr("198.51.100.40"))
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .param("tenantId", OTHER_TENANT_ID))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));

        mockMvc.perform(post("/api/v1/reconciliations/run")
                        .with(remoteAddr("198.51.100.40"))
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .param("tenantId", OTHER_TENANT_ID))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));

        mockMvc.perform(get("/api/v1/audit-logs")
                        .with(remoteAddr("198.51.100.40"))
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .param("tenantId", OTHER_TENANT_ID))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));

        MockMultipartFile validCsv = new MockMultipartFile(
                "file",
                "tamper_test.csv",
                "text/csv",
                """
                cuit,issue_date,amount,currency,reference_number,description
                30-71123456-9,2026-04-01,1000.0000,ARS,FC-A-0001-00000001,Test
                """.getBytes(StandardCharsets.UTF_8)
        );

        mockMvc.perform(multipart("/api/v1/ingestions/upload")
                        .file(validCsv)
                        .with(remoteAddr("198.51.100.40"))
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .param("sourceType", "AFIP_PURCHASES")
                        .param("tenantId", OTHER_TENANT_ID))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));

        mockMvc.perform(multipart("/api/v1/ingestions/upload")
                        .file(validCsv)
                        .with(remoteAddr("198.51.100.40"))
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .param("sourceType", "AFIP_PURCHASES")
                        .param("uploadedBy", String.valueOf(supervisorUser.getId() + 9999L)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));
    }

    @Test
    void maliciousFilenameIsSanitizedWithoutPathTraversalAndInvalidUploadsAreRejected() throws Exception {
        String token = loginAndGetAccessToken("198.51.100.50");

        String csvContent = """
                cuit,issue_date,amount,currency,reference_number,description
                30-71123456-9,2026-04-10,2500.7500,ARS,FC-A-0001-00009999,Proveedor Seguro SA
                """;
        MockMultipartFile traversalCsv = new MockMultipartFile(
                "file",
                "../../etc/passwd.csv",
                "text/csv",
                csvContent.getBytes(StandardCharsets.UTF_8)
        );

        MvcResult result = mockMvc.perform(multipart("/api/v1/ingestions/upload")
                        .file(traversalCsv)
                        .with(remoteAddr("198.51.100.50"))
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .param("sourceType", "AFIP_PURCHASES"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.originalFilename").value("passwd.csv"))
                .andExpect(jsonPath("$.tenantId").value(TENANT_ID))
                .andExpect(jsonPath("$.uploadedBy").value(supervisorUser.getId()))
                .andReturn();

        JsonNode body = objectMapper.readTree(result.getResponse().getContentAsString());
        long batchId = body.get("id").asLong();
        String storedFilename = jdbcTemplate.queryForObject(
                "SELECT original_filename FROM ingestion_batches WHERE id = ?",
                String.class,
                batchId
        );
        assertThat(storedFilename)
                .isEqualTo("passwd.csv")
                .doesNotContain("..")
                .doesNotContain("/")
                .doesNotContain("\\");

        MockMultipartFile nonCsvFile = new MockMultipartFile(
                "file",
                "../../etc/passwd",
                "text/plain",
                "root:x:0:0:root:/root:/bin/bash".getBytes(StandardCharsets.UTF_8)
        );

        mockMvc.perform(multipart("/api/v1/ingestions/upload")
                        .file(nonCsvFile)
                        .with(remoteAddr("198.51.100.50"))
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .param("sourceType", "AFIP_PURCHASES"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INGESTION_FILE"));

        MockMultipartFile emptyCsv = new MockMultipartFile(
                "file",
                "empty.csv",
                "text/csv",
                new byte[0]
        );

        mockMvc.perform(multipart("/api/v1/ingestions/upload")
                        .file(emptyCsv)
                        .with(remoteAddr("198.51.100.50"))
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .param("sourceType", "AFIP_PURCHASES"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INGESTION_FILE"));
    }

    @Test
    void jwtPropertiesFailsFastWhenSecretIsShorterThan256Bits() {
        assertThatThrownBy(() -> new JwtProperties("short-secret-under-32-bytes", 3_600_000L, "auditflow"))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("32 bytes");
    }

    @Test
    void malformedJsonReturnsBadRequestProblemDetailAndIncludesRequestCorrelationId() throws Exception {
        mockMvc.perform(post("/api/v1/auth/login")
                        .with(remoteAddr("198.51.100.60"))
                        .header("X-Request-Id", "req-audit-001")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{invalid-json"))
                .andExpect(status().isBadRequest())
                .andExpect(header().string("X-Request-Id", "req-audit-001"))
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.code").value("INVALID_REQUEST_BODY"));
    }

    private String loginAndGetAccessToken(String clientIp) throws Exception {
        MvcResult loginResult = mockMvc.perform(post("/api/v1/auth/login")
                        .with(remoteAddr(clientIp))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new LoginRequest(SUPERVISOR_EMAIL, SUPERVISOR_PASSWORD)
                        )))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode json = objectMapper.readTree(loginResult.getResponse().getContentAsString());
        return json.get("accessToken").asText();
    }

    private static RequestPostProcessor remoteAddr(String ip) {
        return request -> {
            request.setRemoteAddr(ip);
            return request;
        };
    }
}
