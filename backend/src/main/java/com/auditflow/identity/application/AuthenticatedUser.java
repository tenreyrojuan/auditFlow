package com.auditflow.identity.application;

import com.auditflow.identity.domain.UserRole;

/**
 * Immutable authenticated principal extracted from the JWT Bearer token.
 */
public record AuthenticatedUser(
        Long userId,
        String tenantId,
        String email,
        UserRole role
) {
}
