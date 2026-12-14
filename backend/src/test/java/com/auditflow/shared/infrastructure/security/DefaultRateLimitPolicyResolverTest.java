package com.auditflow.shared.infrastructure.security;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class DefaultRateLimitPolicyResolverTest {

    private final DefaultRateLimitPolicyResolver resolver = new DefaultRateLimitPolicyResolver(
            new RateLimitProperties(true, 10, 20, 120)
    );

    @Test
    void resolvesLoginHeavyAndDefaultPoliciesByMethodAndPath() {
        assertThat(resolver.resolve("POST", "/api/v1/auth/login"))
                .isEqualTo(new RateLimitPolicy("login", 10));
        assertThat(resolver.resolve("POST", "/api/v1/ingestions/upload"))
                .isEqualTo(new RateLimitPolicy("heavy", 20));
        assertThat(resolver.resolve("POST", "/api/v1/reconciliations/run"))
                .isEqualTo(new RateLimitPolicy("heavy", 20));
        assertThat(resolver.resolve("GET", "/api/v1/auth/login"))
                .isEqualTo(new RateLimitPolicy("default", 120));
        assertThat(resolver.resolve("GET", "/api/v1/reconciliations/anomalies"))
                .isEqualTo(new RateLimitPolicy("default", 120));
    }
}
