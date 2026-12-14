package com.auditflow.identity.application;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChangePasswordRequest(
        @NotBlank(message = "La contraseña actual es obligatoria.")
        String currentPassword,

        @NotBlank(message = "La nueva contraseña es obligatoria.")
        @Size(min = 12, max = 128, message = "La nueva contraseña debe tener entre 12 y 128 caracteres.")
        String newPassword
) {
}
