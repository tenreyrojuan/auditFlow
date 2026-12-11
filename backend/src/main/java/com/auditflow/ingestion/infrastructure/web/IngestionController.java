package com.auditflow.ingestion.infrastructure.web;

import com.auditflow.shared.domain.DomainException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * File ingestion HTTP skeleton (Phase 2).
 */
@RestController
@RequestMapping("/api/v1/ingestions")
public class IngestionController {

    @PostMapping
    public void uploadBatch() {
        throw new DomainException(
                "NOT_IMPLEMENTED",
                "Ingesta batch pendiente de implementación en Fase 2.",
                HttpStatus.NOT_IMPLEMENTED
        );
    }

    @GetMapping
    public void listBatches() {
        throw new DomainException(
                "NOT_IMPLEMENTED",
                "Listado de lotes pendiente de implementación en Fase 2.",
                HttpStatus.NOT_IMPLEMENTED
        );
    }
}
