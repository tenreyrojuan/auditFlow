package com.auditflow.ingestion.infrastructure.batch;

import com.auditflow.ingestion.application.TemporaryFileStorage;
import com.auditflow.ingestion.infrastructure.persistence.IngestionBatchJpaRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.batch.core.BatchStatus;
import org.springframework.batch.core.JobExecution;
import org.springframework.batch.core.JobExecutionListener;
import org.springframework.batch.core.StepExecution;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Updates IngestionBatch terminal state, soft-deletes partial rows on failed batches
 * (never executing physical DELETEs), and cleans up the temporary uploaded CSV file.
 */
@Component
public class IngestionJobCompletionListener implements JobExecutionListener {

    private static final Logger log = LoggerFactory.getLogger(IngestionJobCompletionListener.class);

    private static final String SOFT_DELETE_PARTIAL_RECORDS_SQL = """
            UPDATE financial_records
               SET deleted_at = CURRENT_TIMESTAMP(6)
             WHERE batch_id = ?
               AND deleted_at IS NULL
            """;

    private final IngestionBatchJpaRepository batchRepository;
    private final TemporaryFileStorage temporaryFileStorage;
    private final JdbcTemplate jdbcTemplate;

    public IngestionJobCompletionListener(
            IngestionBatchJpaRepository batchRepository,
            TemporaryFileStorage temporaryFileStorage,
            JdbcTemplate jdbcTemplate
    ) {
        this.batchRepository = batchRepository;
        this.temporaryFileStorage = temporaryFileStorage;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void afterJob(JobExecution jobExecution) {
        Long batchId = jobExecution.getJobParameters().getLong("batchId");
        String filePath = jobExecution.getJobParameters().getString("filePath");

        try {
            if (batchId == null) {
                log.warn("Ingestion job finished without batchId parameter.");
                return;
            }

            long readCount = 0;
            long writeCount = 0;
            long skipCount = 0;
            for (StepExecution stepExecution : jobExecution.getStepExecutions()) {
                readCount += stepExecution.getReadCount();
                writeCount += stepExecution.getWriteCount();
                skipCount += stepExecution.getReadSkipCount()
                        + stepExecution.getProcessSkipCount()
                        + stepExecution.getWriteSkipCount();
            }

            int totalRows = Math.toIntExact(readCount + skipCount);
            int processedRows = Math.toIntExact(writeCount);
            int failedRows = Math.toIntExact(skipCount);

            batchRepository.findById(batchId).ifPresent(batch -> {
                if (jobExecution.getStatus() == BatchStatus.COMPLETED) {
                    batch.markCompleted(totalRows, processedRows, failedRows);
                } else {
                    int softDeleted = jdbcTemplate.update(SOFT_DELETE_PARTIAL_RECORDS_SQL, batchId);
                    if (softDeleted > 0) {
                        log.warn("Soft-deleted {} partial financial_records from failed batchId={}", softDeleted, batchId);
                    }
                    String errorSummary = extractFailureSummary(jobExecution.getAllFailureExceptions());
                    batch.markFailed(totalRows, 0, Math.max(failedRows, totalRows), errorSummary);
                }
                batchRepository.save(batch);
            });
        } finally {
            temporaryFileStorage.deleteQuietly(filePath);
        }
    }

    private static String extractFailureSummary(List<Throwable> exceptions) {
        if (exceptions == null || exceptions.isEmpty()) {
            return "El procesamiento batch finalizó con error.";
        }
        return exceptions.stream()
                .map(ex -> ex.getMessage() != null ? ex.getMessage() : ex.getClass().getSimpleName())
                .collect(Collectors.joining(" | "));
    }
}
