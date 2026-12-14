package com.auditflow.ingestion.application;

import com.auditflow.ingestion.domain.DuplicateIngestionFileException;
import com.auditflow.ingestion.domain.IngestionBatch;
import com.auditflow.ingestion.domain.IngestionBatchNotFoundException;
import com.auditflow.ingestion.domain.IngestionStatus;
import com.auditflow.ingestion.infrastructure.persistence.IngestionBatchJpaRepository;
import com.auditflow.shared.application.HashUtils;
import com.auditflow.shared.application.PageRequests;
import com.auditflow.shared.domain.PageResponse;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Objects;

/**
 * Coordinates SHA-256 idempotency verification, batch registration, and delegated batch execution.
 */
@Service
public class IngestionService implements IngestionUseCase {

    private final IngestionBatchJpaRepository batchRepository;
    private final IngestionJobRunner ingestionJobRunner;

    public IngestionService(
            IngestionBatchJpaRepository batchRepository,
            IngestionJobRunner ingestionJobRunner
    ) {
        this.batchRepository = batchRepository;
        this.ingestionJobRunner = ingestionJobRunner;
    }

    @Override
    @PreAuthorize("hasAnyRole('ANALYST', 'SUPERVISOR', 'ADMIN')")
    public IngestionBatchResponse uploadAndProcess(UploadCsvCommand command) {
        Objects.requireNonNull(command, "Upload command is required.");

        String fileHash = HashUtils.sha256Hex(command.fileContent());
        IngestionBatch savedBatch = registerProcessingBatch(command, fileHash);

        ingestionJobRunner.run(savedBatch, command.fileContent());

        IngestionBatch finalBatch = batchRepository.findByIdAndDeletedAtIsNull(savedBatch.getId())
                .orElse(savedBatch);
        return IngestionBatchResponse.from(finalBatch);
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("hasAnyRole('ANALYST', 'SUPERVISOR', 'ADMIN')")
    public PageResponse<IngestionBatchResponse> listBatches(String tenantId, int page, int size) {
        String normalizedTenantId = requireTenantId(tenantId);
        Page<IngestionBatch> result = batchRepository
                .findByTenantIdAndDeletedAtIsNullOrderByCreatedAtDesc(normalizedTenantId, PageRequests.of(page, size));
        return PageResponse.from(result.map(IngestionBatchResponse::from));
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("hasAnyRole('ANALYST', 'SUPERVISOR', 'ADMIN')")
    public IngestionBatchResponse getBatch(Long id, String tenantId) {
        String normalizedTenantId = requireTenantId(tenantId);
        IngestionBatch batch = batchRepository.findByIdAndTenantIdAndDeletedAtIsNull(id, normalizedTenantId)
                .orElseThrow(() -> new IngestionBatchNotFoundException(id));
        return IngestionBatchResponse.from(batch);
    }

    private IngestionBatch registerProcessingBatch(UploadCsvCommand command, String fileHash) {
        if (batchRepository.existsByTenantIdAndFileHashAndStatusNotAndDeletedAtIsNull(
                command.tenantId(),
                fileHash,
                IngestionStatus.FAILED
        )) {
            throw new DuplicateIngestionFileException(fileHash);
        }

        IngestionBatch batch = new IngestionBatch(
                command.tenantId(),
                command.sourceType(),
                command.filename().value(),
                fileHash,
                command.uploadedByUserId()
        );
        batch.markProcessing();

        try {
            return batchRepository.saveAndFlush(batch);
        } catch (DataIntegrityViolationException ex) {
            throw new DuplicateIngestionFileException(fileHash);
        }
    }

    private static String requireTenantId(String tenantId) {
        if (tenantId == null || tenantId.isBlank()) {
            throw new AccessDeniedException("El identificador de tenant es obligatorio.");
        }
        return tenantId.trim();
    }
}
