package com.auditflow.ingestion.infrastructure.batch;

import com.auditflow.ingestion.application.IngestionJobRunner;
import com.auditflow.ingestion.application.TemporaryFileStorage;
import com.auditflow.ingestion.domain.IngestionBatch;
import com.auditflow.ingestion.infrastructure.persistence.IngestionBatchJpaRepository;
import com.auditflow.shared.domain.DomainException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.batch.core.Job;
import org.springframework.batch.core.JobParameters;
import org.springframework.batch.core.JobParametersBuilder;
import org.springframework.batch.core.launch.JobLauncher;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.nio.file.Path;

/**
 * Spring Batch Adapter/Facade implementing IngestionJobRunner.
 * Encapsulates temporary CSV staging, Spring Batch JobParameters/checked exceptions,
 * and failure compensation (temp file cleanup + FAILED batch state).
 */
@Component
public class SpringBatchIngestionJobRunner implements IngestionJobRunner {

    private static final Logger log = LoggerFactory.getLogger(SpringBatchIngestionJobRunner.class);

    private final JobLauncher jobLauncher;
    private final Job ingestionJob;
    private final TemporaryFileStorage temporaryFileStorage;
    private final IngestionBatchJpaRepository batchRepository;

    public SpringBatchIngestionJobRunner(
            JobLauncher jobLauncher,
            @Qualifier("ingestionJob") Job ingestionJob,
            TemporaryFileStorage temporaryFileStorage,
            IngestionBatchJpaRepository batchRepository
    ) {
        this.jobLauncher = jobLauncher;
        this.ingestionJob = ingestionJob;
        this.temporaryFileStorage = temporaryFileStorage;
        this.batchRepository = batchRepository;
    }

    @Override
    public void run(IngestionBatch batch, byte[] fileContent) {
        Path tempFile = null;
        try {
            tempFile = temporaryFileStorage.storeCsv(fileContent);
            JobParameters jobParameters = new JobParametersBuilder()
                    .addLong("batchId", batch.getId())
                    .addString("tenantId", batch.getTenantId())
                    .addString("sourceType", batch.getSourceType().name())
                    .addString("filePath", tempFile.toAbsolutePath().toString())
                    .addString("fileHash", batch.getFileHash())
                    .toJobParameters();
            jobLauncher.run(ingestionJob, jobParameters);
        } catch (DomainException ex) {
            temporaryFileStorage.deleteQuietly(tempFile);
            markFailed(batch, ex.getMessage());
            throw ex;
        } catch (Exception ex) {
            log.error("Failed to launch ingestion batch job for batchId={}", batch.getId(), ex);
            temporaryFileStorage.deleteQuietly(tempFile);
            markFailed(batch, "Error interno al iniciar el procesamiento batch del archivo.");
            throw new DomainException(
                    "INGESTION_JOB_ERROR",
                    "No se pudo ejecutar el procesamiento batch del archivo.",
                    HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    private void markFailed(IngestionBatch batch, String errorSummary) {
        batch.markFailed(0, 0, 0, errorSummary);
        batchRepository.save(batch);
    }
}
