package com.auditflow.shared.infrastructure.seed;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Configuration properties governing the optional idempotent demo data seeder.
 * Disabled by default unless APP_SEED_DEMO_ENABLED=true is explicitly configured.
 */
@ConfigurationProperties(prefix = "app.seed.demo")
public record DemoSeedProperties(
        boolean enabled,
        String tenantId,
        String defaultPassword
) {

    public static final String DEFAULT_TENANT_ID = "default-tenant";
    public static final String FALLBACK_DEMO_PASSWORD = "AuditFlowDemo2026!";

    public DemoSeedProperties {
        if (tenantId == null || tenantId.isBlank()) {
            tenantId = DEFAULT_TENANT_ID;
        } else {
            tenantId = tenantId.trim();
        }
        if (defaultPassword == null || defaultPassword.isBlank()) {
            defaultPassword = FALLBACK_DEMO_PASSWORD;
        }
    }
}
