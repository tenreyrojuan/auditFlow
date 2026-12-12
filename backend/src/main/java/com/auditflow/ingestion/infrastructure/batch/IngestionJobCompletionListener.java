package com.auditflow.ingestion.infrastructure.batch;

import com.auditflow.ingestion.infrastructure.persistence.IngestionBatchJpaRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.batch.core.BatchStatus;
import org.springframework.batch.core.JobExecution;
import org.springframework.batch.core.JobExecutionListener;
import org.springframework.batch.core.StepExecution;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Updates IngestionBatch terminal state and cleans up the temporary uploaded CSV file.
 */
@Component
public class IngestionJobCompletionListener implements JobExecutionListener {

    private static final Logger log = LoggerFactory.getLogger(IngestionJobCompletionListener.class);

    private final IngestionBatchJpaRepository batchRepository;

    public IngestionJobCompletionListener(IngestionBatchJpaRepository batchRepository) {
        this.batchRepository = batchRepository;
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
                    String errorSummary = extractFailureSummary(jobExecution.getAllFailureExceptions());
                    batch.markFailed(totalRows, processedRows, failedRows, errorSummary);
                }
                batchRepository.save(batch);
            });
        } finally {
            deleteTempFile(filePath);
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

    private static void deleteTempFile(String filePath) {
        if (filePath == null || filePath.isBlank()) {
            return;
        }
        try {
            Files.deleteIfExists(Path.of(filePath));
        } catch (IOException ex) {
            log.warn("Failed to delete temporary ingestion file {}", filePath, ex);
        }
    }
}
