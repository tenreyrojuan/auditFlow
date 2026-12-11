package com.auditflow.reconciliation.infrastructure.web;

import com.auditflow.shared.domain.DomainException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Reconciliation & anomaly workflow HTTP skeleton (Phase 3).
 */
@RestController
@RequestMapping("/api/v1/reconciliation")
public class ReconciliationController {

    @GetMapping("/anomalies")
    public void listAnomalies() {
        throw new DomainException(
                "NOT_IMPLEMENTED",
                "Consulta de anomalías pendiente de implementación en Fase 3.",
                HttpStatus.NOT_IMPLEMENTED
        );
    }
}
