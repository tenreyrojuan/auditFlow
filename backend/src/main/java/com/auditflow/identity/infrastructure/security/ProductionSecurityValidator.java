package com.auditflow.identity.infrastructure.security;

import com.auditflow.identity.application.JwtProperties;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.util.Set;

/**
 * Fails fast on production startup if known development/example placeholder JWT secrets are used.
 */
@Component
@Profile("prod")
public class ProductionSecurityValidator {

    private static final Set<String> FORBIDDEN_PLACEHOLDER_SECRETS = Set.of(
            "dev-only-insecure-secret-change-in-production-32bytes!",
            "change-this-to-a-strong-256-bit-secret-key-for-auditflow-jwt"
    );

    public ProductionSecurityValidator(JwtProperties jwtProperties) {
        String secret = jwtProperties.secret().trim();
        if (FORBIDDEN_PLACEHOLDER_SECRETS.contains(secret)
                || secret.toLowerCase().contains("change-in-production")
                || secret.toLowerCase().contains("change-this")) {
            throw new IllegalStateException(
                    "Insecure placeholder JWT_SECRET detected under 'prod' profile. "
                            + "Configure a cryptographically random 256-bit secret."
            );
        }
    }
}
