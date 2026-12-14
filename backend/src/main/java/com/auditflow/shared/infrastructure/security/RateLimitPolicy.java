package com.auditflow.shared.infrastructure.security;

/**
 * Value Object describing the rate-limit bucket category and per-minute quota for an endpoint.
 */
public record RateLimitPolicy(String category, int limitPerMinute) {
}
