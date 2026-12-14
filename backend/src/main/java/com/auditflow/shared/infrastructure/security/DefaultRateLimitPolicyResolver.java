package com.auditflow.shared.infrastructure.security;

import org.springframework.http.HttpMethod;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Set;

/**
 * Default Strategy implementation matching sensitive authentication and heavy batch endpoints
 * before falling back to the general API quota.
 */
@Component
public class DefaultRateLimitPolicyResolver implements RateLimitPolicyResolver {

    private record RouteRule(HttpMethod method, Set<String> paths, RateLimitPolicy policy) {
        boolean matches(String httpMethod, String normalizedPath) {
            return method.matches(httpMethod) && paths.contains(normalizedPath);
        }
    }

    private final List<RouteRule> rules;
    private final RateLimitPolicy defaultPolicy;

    public DefaultRateLimitPolicyResolver(RateLimitProperties properties) {
        this.rules = List.of(
                new RouteRule(
                        HttpMethod.POST,
                        Set.of("/api/v1/auth/login"),
                        new RateLimitPolicy("login", properties.loginRequestsPerMinute())
                ),
                new RouteRule(
                        HttpMethod.POST,
                        Set.of("/api/v1/ingestions/upload", "/api/v1/reconciliations/run"),
                        new RateLimitPolicy("heavy", properties.heavyRequestsPerMinute())
                )
        );
        this.defaultPolicy = new RateLimitPolicy("default", properties.defaultRequestsPerMinute());
    }

    @Override
    public RateLimitPolicy resolve(String httpMethod, String normalizedPath) {
        return rules.stream()
                .filter(rule -> rule.matches(httpMethod, normalizedPath))
                .map(RouteRule::policy)
                .findFirst()
                .orElse(defaultPolicy);
    }
}
