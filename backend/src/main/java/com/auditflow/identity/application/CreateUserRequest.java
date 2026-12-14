package com.auditflow.identity.application;

import com.auditflow.identity.domain.UserRole;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateUserRequest(
        @NotBlank(message = "El correo electrónico es obligatorio.")
        @Email(message = "El correo electrónico no tiene un formato válido.")
        @Size(max = 180, message = "El correo electrónico no puede superar los 180 caracteres.")
        String email,

        @NotBlank(message = "El nombre completo es obligatorio.")
        @Size(max = 150, message = "El nombre completo no puede superar los 150 caracteres.")
        String fullName,

        @NotBlank(message = "La contraseña inicial es obligatoria.")
        @Size(min = 12, max = 128, message = "La contraseña debe tener entre 12 y 128 caracteres.")
        String password,

        @NotNull(message = "El rol del usuario es obligatorio.")
        UserRole role
) {
}
