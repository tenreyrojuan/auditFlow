package com.auditflow.identity.application;

import com.auditflow.identity.domain.UserRole;
import jakarta.validation.constraints.NotNull;

public record UpdateUserRoleRequest(
        @NotNull(message = "El nuevo rol es obligatorio.")
        UserRole role
) {
}
