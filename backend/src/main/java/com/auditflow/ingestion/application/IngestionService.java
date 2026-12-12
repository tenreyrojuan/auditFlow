package com.auditflow.ingestion.application;

import com.auditflow.ingestion.domain.DuplicateIngestionFileException;
import com.auditflow.ingestion.domain.IngestionBatch;
import com.auditflow.ingestion.domain.IngestionBatchNotFoundException;
import com.auditflow.ingestion.domain.InvalidIngestionFileException;
import com.auditflow.ingestion.infrastructure.persistence.IngestionBatchJpaRepository;
import com.auditflow.shared.application.HashUtils;
import com.auditflow.shared.domain.DomainException;
import com.auditflow.shared.domain.PageResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.batch.core.Job;
import org.springframework.batch.core.JobParameters;
import org.springframework.batch.core.JobParametersBuilder;
import org.springframework.batch.core.launch.JobLauncher;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

/**
 * Coordinates SHA-256 idempotency verification, batch registration, and Spring Batch job launch.
 */
@Service
public class IngestionService implements IngestionUseCase {

    private static final Logger log = LoggerFactory.getLogger(IngestionService.class);
    private static final int MAX_PAGE_SIZE = 100;

    private final IngestionBatchJpaRepository batchRepository;
    private final JobLauncher jobLauncher;
    private final Job ingestionJob;
    private final NamedParameterJdbcTemplate jdbcTemplate;

    public IngestionService(
            IngestionBatchJpaRepository batchRepository,
            JobLauncher jobLauncher,
            @Qualifier("ingestionJob") Job ingestionJob,
            NamedParameterJdbcTemplate jdbcTemplate
    ) {
        this.batchRepository = batchRepository;
        this.jobLauncher = jobLauncher;
        this.ingestionJob = ingestionJob;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public IngestionBatchResponse uploadAndProcess(UploadCsvCommand command) {
        validateUploadCommand(command);

        String normalizedTenantId = command.tenantId().trim();
        String fileHash = HashUtils.sha256Hex(command.fileContent());

        if (batchRepository.existsByFileHash(fileHash)) {
            throw new DuplicateIngestionFileException(fileHash);
        }

        Long uploadedBy = resolveUploadedByUserId(
                command.uploadedByUserId(),
                normalizedTenantId,
                command.authenticatedUsername()
        );

        Path tempFile = writeTempCsvFile(command.fileContent());

        IngestionBatch batch = new IngestionBatch(
                normalizedTenantId,
                command.sourceType(),
                command.originalFilename().trim(),
                fileHash,
                uploadedBy
        );
        batch.markProcessing();

        IngestionBatch savedBatch;
        try {
            savedBatch = batchRepository.saveAndFlush(batch);
        } catch (DataIntegrityViolationException ex) {
            deleteQuietly(tempFile);
            throw new DuplicateIngestionFileException(fileHash);
        }

        JobParameters jobParameters = new JobParametersBuilder()
                .addLong("batchId", savedBatch.getId())
                .addString("tenantId", normalizedTenantId)
                .addString("sourceType", command.sourceType().name())
                .addString("filePath", tempFile.toAbsolutePath().toString())
                .addString("fileHash", fileHash)
                .toJobParameters();

        try {
            jobLauncher.run(ingestionJob, jobParameters);
        } catch (Exception ex) {
            deleteQuietly(tempFile);
            savedBatch.markFailed(0, 0, 0, "Error al iniciar el job de ingesta: " + ex.getMessage());
            batchRepository.save(savedBatch);
            throw new DomainException(
                    "INGESTION_JOB_ERROR",
                    "No se pudo ejecutar el procesamiento batch del archivo.",
                    HttpStatus.INTERNAL_SERVER_ERROR
            );
        }

        IngestionBatch finalBatch = batchRepository.findByIdAndDeletedAtIsNull(savedBatch.getId())
                .orElse(savedBatch);
        return IngestionBatchResponse.from(finalBatch);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<IngestionBatchResponse> listBatches(String tenantId, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        Pageable pageable = PageRequest.of(safePage, safeSize);

        Page<IngestionBatch> result;
        if (tenantId != null && !tenantId.isBlank()) {
            result = batchRepository.findByTenantIdAndDeletedAtIsNullOrderByCreatedAtDesc(tenantId.trim(), pageable);
        } else {
            result = batchRepository.findByDeletedAtIsNullOrderByCreatedAtDesc(pageable);
        }

        return PageResponse.from(result.map(IngestionBatchResponse::from));
    }

    @Override
    @Transactional(readOnly = true)
    public IngestionBatchResponse getBatch(Long id, String tenantId) {
        IngestionBatch batch;
        if (tenantId != null && !tenantId.isBlank()) {
            batch = batchRepository.findByIdAndTenantIdAndDeletedAtIsNull(id, tenantId.trim())
                    .orElseThrow(() -> new IngestionBatchNotFoundException(id));
        } else {
            batch = batchRepository.findByIdAndDeletedAtIsNull(id)
                    .orElseThrow(() -> new IngestionBatchNotFoundException(id));
        }
        return IngestionBatchResponse.from(batch);
    }

    private void validateUploadCommand(UploadCsvCommand command) {
        if (command == null || command.fileContent() == null || command.fileContent().length == 0) {
            throw new InvalidIngestionFileException("El archivo CSV es obligatorio y no puede estar vacío.");
        }
        if (command.tenantId() == null || command.tenantId().isBlank()) {
            throw new InvalidIngestionFileException("El identificador de tenant (tenantId) es obligatorio.");
        }
        if (command.sourceType() == null) {
            throw new InvalidIngestionFileException("El tipo de fuente (sourceType) es obligatorio.");
        }
        if (command.originalFilename() == null || command.originalFilename().isBlank()) {
            throw new InvalidIngestionFileException("El nombre del archivo original es obligatorio.");
        }
    }

    private Long resolveUploadedByUserId(Long explicitUserId, String tenantId, String authenticatedUsername) {
        if (explicitUserId != null) {
            return explicitUserId;
        }

        if (authenticatedUsername != null && !authenticatedUsername.isBlank()) {
            List<Long> byEmail = jdbcTemplate.queryForList(
                    "SELECT id FROM users WHERE email = :email AND deleted_at IS NULL LIMIT 1",
                    new MapSqlParameterSource("email", authenticatedUsername.trim()),
                    Long.class
            );
            if (!byEmail.isEmpty()) {
                return byEmail.getFirst();
            }
        }

        List<Long> byTenant = jdbcTemplate.queryForList(
                "SELECT id FROM users WHERE tenant_id = :tenantId AND deleted_at IS NULL ORDER BY id ASC LIMIT 1",
                new MapSqlParameterSource("tenantId", tenantId),
                Long.class
        );
        if (!byTenant.isEmpty()) {
            return byTenant.getFirst();
        }

        List<Long> anyUser = jdbcTemplate.queryForList(
                "SELECT id FROM users WHERE deleted_at IS NULL ORDER BY id ASC LIMIT 1",
                new MapSqlParameterSource(),
                Long.class
        );
        if (!anyUser.isEmpty()) {
            return anyUser.getFirst();
        }

        throw new DomainException(
                "USER_NOT_FOUND",
                "No se encontró un usuario válido para registrar el lote de ingesta.",
                HttpStatus.BAD_REQUEST
        );
    }

    private Path writeTempCsvFile(byte[] content) {
        try {
            Path tempFile = Files.createTempFile("auditflow-ingestion-", ".csv");
            Files.write(tempFile, content);
            return tempFile;
        } catch (IOException ex) {
            throw new DomainException(
                    "TEMP_FILE_ERROR",
                    "No se pudo almacenar temporalmente el archivo CSV para su procesamiento.",
                    HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    private void deleteQuietly(Path path) {
        try {
            Files.deleteIfExists(path);
        } catch (IOException ex) {
            log.warn("Could not delete temporary ingestion file {}", path, ex);
        }
    }
}
