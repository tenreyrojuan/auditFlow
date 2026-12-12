package com.auditflow.ingestion.infrastructure.web;

import com.auditflow.identity.application.AuthenticatedContextResolver;
import com.auditflow.identity.application.AuthenticatedUser;
import com.auditflow.ingestion.application.IngestionBatchResponse;
import com.auditflow.ingestion.application.IngestionService;
import com.auditflow.ingestion.application.IngestionUseCase;
import com.auditflow.ingestion.domain.InvalidIngestionFileException;
import com.auditflow.ingestion.domain.SourceType;
import com.auditflow.shared.domain.PageResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

/**
 * REST endpoints for CSV file ingestion and batch status tracking.
 * All tenant and user context is strictly derived from the authenticated principal.
 */
@RestController
@RequestMapping("/api/v1/ingestions")
public class IngestionController {

    private final IngestionUseCase ingestionUseCase;
    private final AuthenticatedContextResolver contextResolver;

    public IngestionController(
            IngestionUseCase ingestionUseCase,
            AuthenticatedContextResolver contextResolver
    ) {
        this.ingestionUseCase = ingestionUseCase;
        this.contextResolver = contextResolver;
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('ANALYST', 'SUPERVISOR', 'ADMIN')")
    public ResponseEntity<IngestionBatchResponse> uploadBatch(
            @RequestParam("file") MultipartFile file,
            @RequestParam("sourceType") SourceType sourceType,
            @RequestParam(value = "tenantId", required = false) String tenantId,
            @RequestParam(value = "uploadedBy", required = false) Long uploadedBy,
            Authentication authentication
    ) {
        AuthenticatedUser currentUser = contextResolver.requireCurrentUser(authentication);
        String effectiveTenantId = contextResolver.resolveTenantId(tenantId, currentUser);
        Long effectiveUploadedBy = contextResolver.resolveUserId(uploadedBy, currentUser);

        if (file == null || file.isEmpty()) {
            throw new InvalidIngestionFileException("El archivo CSV es obligatorio y no puede estar vacío.");
        }

        String sanitizedFilename = IngestionService.sanitizeCsvFilename(file.getOriginalFilename());

        byte[] content;
        try {
            content = file.getBytes();
        } catch (IOException ex) {
            throw new InvalidIngestionFileException("No se pudo leer el contenido del archivo CSV cargado.");
        }

        if (content.length == 0) {
            throw new InvalidIngestionFileException("El archivo CSV es obligatorio y no puede estar vacío.");
        }

        IngestionBatchResponse response = ingestionUseCase.uploadAndProcess(
                new IngestionUseCase.UploadCsvCommand(
                        effectiveTenantId,
                        sourceType,
                        sanitizedFilename,
                        content,
                        effectiveUploadedBy,
                        currentUser.email()
                )
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ANALYST', 'SUPERVISOR', 'ADMIN')")
    public ResponseEntity<PageResponse<IngestionBatchResponse>> listBatches(
            @RequestParam(value = "tenantId", required = false) String tenantId,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size,
            Authentication authentication
    ) {
        AuthenticatedUser currentUser = contextResolver.requireCurrentUser(authentication);
        String effectiveTenantId = contextResolver.resolveTenantId(tenantId, currentUser);
        return ResponseEntity.ok(ingestionUseCase.listBatches(effectiveTenantId, page, size));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ANALYST', 'SUPERVISOR', 'ADMIN')")
    public ResponseEntity<IngestionBatchResponse> getBatch(
            @PathVariable Long id,
            @RequestParam(value = "tenantId", required = false) String tenantId,
            Authentication authentication
    ) {
        AuthenticatedUser currentUser = contextResolver.requireCurrentUser(authentication);
        String effectiveTenantId = contextResolver.resolveTenantId(tenantId, currentUser);
        return ResponseEntity.ok(ingestionUseCase.getBatch(id, effectiveTenantId));
    }
}
