package com.auditflow.identity.application;

import com.auditflow.identity.domain.UserRole;

public record LoginResponse(
        String accessToken,
        String tokenType,
        long expiresInSeconds,
        UserRole role
) {
}
