package com.auditflow.identity.infrastructure.persistence;

import com.auditflow.identity.domain.User;
import com.auditflow.identity.domain.UserRole;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

/**
 * Production-only idempotent initial ADMIN provisioning driven strictly by environment variables.
 * Never seeds hardcoded default credentials.
 */
@Component
@Profile("prod")
@Order(10)
public class ProductionAdminBootstrapRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(ProductionAdminBootstrapRunner.class);
    private static final int MIN_PROD_PASSWORD_LENGTH = 12;

    private final JpaUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String tenantId;
    private final String adminEmail;
    private final String adminPassword;
    private final String adminFullName;

    public ProductionAdminBootstrapRunner(
            JpaUserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${auditflow.bootstrap.admin.tenant-id:default-tenant}") String tenantId,
            @Value("${auditflow.bootstrap.admin.email:}") String adminEmail,
            @Value("${auditflow.bootstrap.admin.password:}") String adminPassword,
            @Value("${auditflow.bootstrap.admin.full-name:Administrador AuditFlow}") String adminFullName
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.tenantId = tenantId;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
        this.adminFullName = adminFullName;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        boolean hasEmail = adminEmail != null && !adminEmail.isBlank();
        boolean hasPassword = adminPassword != null && !adminPassword.isBlank();

        if (!hasEmail && !hasPassword) {
            if (userRepository.countByRoleAndActiveTrueAndDeletedAtIsNull(UserRole.ADMIN) == 0) {
                log.warn(
                        "No active ADMIN user exists in production database. "
                                + "Set BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD to provision the initial administrator."
                );
            }
            return;
        }

        if (!hasEmail || !hasPassword) {
            throw new IllegalStateException(
                    "Both BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD must be provided together."
            );
        }

        if (adminPassword.length() < MIN_PROD_PASSWORD_LENGTH) {
            throw new IllegalStateException(
                    "BOOTSTRAP_ADMIN_PASSWORD must be at least " + MIN_PROD_PASSWORD_LENGTH + " characters long."
            );
        }

        String normalizedEmail = adminEmail.trim().toLowerCase(Locale.ROOT);
        String normalizedTenant = tenantId.trim();

        if (userRepository.existsByTenantIdAndEmail(normalizedTenant, normalizedEmail)) {
            log.info("Production bootstrap admin '{}' already exists for tenant '{}'; skipping.",
                    normalizedEmail, normalizedTenant);
            return;
        }

        User admin = new User(
                normalizedTenant,
                normalizedEmail,
                passwordEncoder.encode(adminPassword),
                adminFullName.trim(),
                UserRole.ADMIN
        );
        userRepository.save(admin);
        log.info("Provisioned initial production ADMIN user '{}' for tenant '{}'.",
                normalizedEmail, normalizedTenant);
    }
}
