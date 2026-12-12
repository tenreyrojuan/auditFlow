package com.auditflow.reconciliation.application;

import com.auditflow.reconciliation.domain.AnomalyStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Request payload to transition an anomaly to its next valid lifecycle state.
 */
public record TransitionAnomalyRequest(
        @NotNull(message = "El estado destino es obligatorio.")
        AnomalyStatus targetStatus,
        @Size(max = 2000, message = "La nota de resolución no puede superar los 2000 caracteres.")
        String resolutionNote
) {
}
