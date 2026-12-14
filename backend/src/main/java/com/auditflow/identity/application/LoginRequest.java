package com.auditflow.identity.application;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank(message = "El correo electrónico es obligatorio.")
        @Email(message = "El correo electrónico no tiene un formato válido.")
        String email,

        @NotBlank(message = "La contraseña es obligatoria.")
        String password,

        @Size(max = 64, message = "El identificador de tenant no puede superar los 64 caracteres.")
        String tenantId
) {
    public LoginRequest(String email, String password) {
        this(email, password, null);
    }
}
