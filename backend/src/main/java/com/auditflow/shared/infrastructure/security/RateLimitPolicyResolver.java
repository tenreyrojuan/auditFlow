package com.auditflow.shared.infrastructure.security;

/**
 * Strategy interface for resolving the applicable HTTP rate-limit policy for a request.
 */
@FunctionalInterface
public interface RateLimitPolicyResolver {

    RateLimitPolicy resolve(String httpMethod, String normalizedPath);
}
