package com.auditflow.identity.application;

import com.auditflow.identity.domain.User;
import com.auditflow.identity.domain.UserRole;

import java.time.Instant;

public record UserResponse(
        Long id,
        String tenantId,
        String email,
        String fullName,
        UserRole role,
        boolean active,
        Instant createdAt,
        Instant updatedAt
) {
    public static UserResponse from(User user) {
        return new UserResponse(
                user.getId(),
                user.getTenantId(),
                user.getEmail(),
                user.getFullName(),
                user.getRole(),
                user.isActive(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }
}
