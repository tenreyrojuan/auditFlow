package com.auditflow.identity;

import com.auditflow.AbstractIntegrationTest;
import com.auditflow.identity.application.ChangePasswordRequest;
import com.auditflow.identity.application.CreateUserRequest;
import com.auditflow.identity.application.JwtProperties;
import com.auditflow.identity.application.LoginRequest;
import com.auditflow.identity.application.UpdateUserRoleRequest;
import com.auditflow.identity.application.UpdateUserStatusRequest;
import com.auditflow.identity.domain.User;
import com.auditflow.identity.domain.UserRole;
import com.auditflow.identity.infrastructure.persistence.JpaUserRepository;
import com.auditflow.identity.infrastructure.security.ProductionSecurityValidator;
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
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@AutoConfigureMockMvc
class UserManagementIntegrationTest extends AbstractIntegrationTest {

    private static final String TENANT_A = "tenant-users-a";
    private static final String TENANT_B = "tenant-users-b";
    private static final String ADMIN_EMAIL = "admin.users@auditflow.local";
    private static final String ADMIN_PASSWORD = "AdminStrongPassword123!";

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

    @BeforeEach
    void setUp() {
        userRepository.save(new User(
                TENANT_A,
                ADMIN_EMAIL,
                passwordEncoder.encode(ADMIN_PASSWORD),
                "Admin Usuarios",
                UserRole.ADMIN
        ));
    }

    @AfterEach
    void tearDown() {
        jdbcTemplate.update("DELETE FROM audit_logs WHERE tenant_id IN (?, ?)", TENANT_A, TENANT_B);
        jdbcTemplate.update("DELETE FROM users WHERE tenant_id IN (?, ?)", TENANT_A, TENANT_B);
    }

    @Test
    void adminCanManageUsersDeactivationImmediatelyRevokesJwtAndAuditTrailIsRecorded() throws Exception {
        String adminToken = login(ADMIN_EMAIL, ADMIN_PASSWORD, null);

        // Create analyst
        MvcResult createdResult = mockMvc.perform(post("/api/v1/users")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateUserRequest(
                                "new.analyst@auditflow.local",
                                "Nueva Analista",
                                "AnalystStrongPass123!",
                                UserRole.ANALYST
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("new.analyst@auditflow.local"))
                .andExpect(jsonPath("$.role").value("ANALYST"))
                .andExpect(jsonPath("$.active").value(true))
                .andReturn();

        long createdUserId = objectMapper.readTree(createdResult.getResponse().getContentAsString()).get("id").asLong();

        // Analyst logs in and cannot access /api/v1/users
        String analystToken = login("new.analyst@auditflow.local", "AnalystStrongPass123!", null);
        mockMvc.perform(get("/api/v1/users")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + analystToken))
                .andExpect(status().isForbidden());

        // Analyst rotates own password
        mockMvc.perform(patch("/api/v1/auth/password")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + analystToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ChangePasswordRequest(
                                "AnalystStrongPass123!",
                                "RotatedStrongPass456!"
                        ))))
                .andExpect(status().isNoContent());

        // Promote analyst to supervisor -> immediate effect on existing token
        mockMvc.perform(patch("/api/v1/users/{id}/role", createdUserId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdateUserRoleRequest(UserRole.SUPERVISOR))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("SUPERVISOR"));

        mockMvc.perform(get("/api/v1/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + analystToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("SUPERVISOR"));

        // Deactivate user -> existing JWT immediately rejected with 401
        mockMvc.perform(patch("/api/v1/users/{id}/status", createdUserId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdateUserStatusRequest(false))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));

        mockMvc.perform(get("/api/v1/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + analystToken))
                .andExpect(status().isUnauthorized());

        Integer auditCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM audit_logs WHERE tenant_id = ? AND entity_type = 'USER' AND entity_id = ?",
                Integer.class,
                TENANT_A,
                createdUserId
        );
        assertThat(auditCount).isEqualTo(4);
    }

    @Test
    void multiTenantSameEmailRequiresTenantIdAndSucceedsWhenProvided() throws Exception {
        String sharedEmail = "shared.user@auditflow.local";
        String sharedPassword = "SharedPassword123!";
        userRepository.save(new User(TENANT_A, sharedEmail, passwordEncoder.encode(sharedPassword), "User A", UserRole.ANALYST));
        userRepository.save(new User(TENANT_B, sharedEmail, passwordEncoder.encode(sharedPassword), "User B", UserRole.SUPERVISOR));

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest(sharedEmail, sharedPassword))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("TENANT_REQUIRED"));

        String tokenTenantB = login(sharedEmail, sharedPassword, TENANT_B);
        mockMvc.perform(get("/api/v1/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenTenantB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tenantId").value(TENANT_B))
                .andExpect(jsonPath("$.role").value("SUPERVISOR"));
    }

    @Test
    void productionSecurityValidatorRejectsPlaceholderSecrets() {
        JwtProperties devPlaceholder = new JwtProperties(
                "dev-only-insecure-secret-change-in-production-32bytes!",
                3_600_000L,
                "auditflow"
        );
        assertThatThrownBy(() -> new ProductionSecurityValidator(devPlaceholder))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("placeholder");
    }

    private String login(String email, String password, String tenantId) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest(email, password, tenantId))))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("accessToken").asText();
    }
}
