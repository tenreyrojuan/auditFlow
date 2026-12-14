package com.auditflow.shared.infrastructure.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Externalized configuration for in-memory HTTP rate limiting.
 */
@ConfigurationProperties(prefix = "auditflow.security.rate-limit")
public record RateLimitProperties(
        boolean enabled,
        int loginRequestsPerMinute,
        int heavyRequestsPerMinute,
        int defaultRequestsPerMinute
) {

    public static final int DEFAULT_LOGIN_RPM = 10;
    public static final int DEFAULT_HEAVY_RPM = 20;
    public static final int DEFAULT_API_RPM = 120;

    public RateLimitProperties {
        if (loginRequestsPerMinute <= 0) {
            loginRequestsPerMinute = DEFAULT_LOGIN_RPM;
        }
        if (heavyRequestsPerMinute <= 0) {
            heavyRequestsPerMinute = DEFAULT_HEAVY_RPM;
        }
        if (defaultRequestsPerMinute <= 0) {
            defaultRequestsPerMinute = DEFAULT_API_RPM;
        }
    }
}
