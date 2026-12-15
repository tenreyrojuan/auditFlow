package com.auditflow.identity.infrastructure.persistence;

import com.auditflow.identity.domain.User;
import com.auditflow.identity.domain.UserRole;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Idempotent local-development seeder for default AuditFlow users.
 */
@Component
@Profile("!test & !prod")
@Order(10)
public class IdentityDataSeeder implements ApplicationRunner {

    public static final String DEFAULT_TENANT_ID = "default-tenant";
    public static final String ADMIN_EMAIL = "admin@auditflow.local";
    public static final String ANALYST_EMAIL = "analyst@auditflow.local";

    /** Default local development passwords (overridable via app.seed.* properties). */
    public static final String DEFAULT_ADMIN_PASSWORD = "Admin123!ChangeMe";
    public static final String DEFAULT_ANALYST_PASSWORD = "Analyst123!ChangeMe";

    private final JpaUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String tenantId;
    private final String adminPassword;
    private final String analystPassword;

    public IdentityDataSeeder(
            JpaUserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.seed.tenant-id:" + DEFAULT_TENANT_ID + "}") String tenantId,
            @Value("${app.seed.admin-password:" + DEFAULT_ADMIN_PASSWORD + "}") String adminPassword,
            @Value("${app.seed.analyst-password:" + DEFAULT_ANALYST_PASSWORD + "}") String analystPassword
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.tenantId = tenantId;
        this.adminPassword = adminPassword;
        this.analystPassword = analystPassword;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        seedUserIfAbsent(ADMIN_EMAIL, adminPassword, "Administrador AuditFlow", UserRole.ADMIN);
        seedUserIfAbsent(ANALYST_EMAIL, analystPassword, "Analista AuditFlow", UserRole.ANALYST);
    }

    private void seedUserIfAbsent(String email, String rawPassword, String fullName, UserRole role) {
        if (!userRepository.existsByEmail(email)) {
            User user = new User(
                    tenantId,
                    email,
                    passwordEncoder.encode(rawPassword),
                    fullName,
                    role
            );
            userRepository.save(user);
        }
    }
}
